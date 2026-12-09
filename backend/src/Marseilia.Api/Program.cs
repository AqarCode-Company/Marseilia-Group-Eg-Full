using Marseilia.Api;
using Marseilia.Api.Middleware;
using Marseilia.Application;
using Marseilia.Infrastructure;
using Marseilia.Infrastructure.Jobs;
using Hangfire;
using Scalar.AspNetCore;
using Serilog;
using Serilog.Formatting.Compact;

var builder = WebApplication.CreateBuilder(args);

// Structured logs to stdout as compact JSON, plus a rolling file for a Windows host
// with no log collector. No PII: phone numbers are masked before they reach a log.
builder.Host.UseSerilog((context, configuration) => configuration
    .ReadFrom.Configuration(context.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console(new CompactJsonFormatter())
    .WriteTo.File(
        "logs/marseilia-api-.log",
        rollingInterval: RollingInterval.Day,
        retainedFileCountLimit: 30));

builder.Services
    .AddMarseiliaOptions(builder.Configuration)
    .AddMarseiliaDatabase(builder.Configuration)
    .AddMarseiliaAuth(builder.Configuration)
    .AddMarseiliaApplication()
    .AddMarseiliaInfrastructure(builder.Configuration)
    .AddMarseiliaApi(builder.Configuration);

var connectionString = builder.Configuration.GetConnectionString("MarseiliaDb");

if (builder.Configuration.GetValue("Hangfire:Enabled", true) && !string.IsNullOrWhiteSpace(connectionString))
{
    builder.Services.AddHangfire(configuration => configuration
        .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
        .UseSimpleAssemblyNameTypeSerializer()
        .UseRecommendedSerializerSettings()
        .UseSqlServerStorage(connectionString));

    builder.Services.AddHangfireServer(options => options.WorkerCount = 2);
}

var app = builder.Build();

app.UseCorrelationId();
app.UseSecurityHeaders();
app.UseExceptionHandling();
app.UseHttpsRedirection();
app.UseCors("frontends");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.MapHealthChecks("/health/live", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = _ => false,
});

app.MapHealthChecks("/health/ready", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready"),
});

app.MapOpenApi();

if (app.Environment.IsDevelopment() || app.Environment.IsStaging())
{
    app.MapScalarApiReference();
}

if (app.Configuration.GetValue("Hangfire:Enabled", true) && !string.IsNullOrWhiteSpace(connectionString))
{
    app.UseHangfireDashboard("/hangfire", new DashboardOptions
    {
        Authorization = app.Environment.IsDevelopment()
            ? []
            : [new Hangfire.Dashboard.LocalRequestsOnlyAuthorizationFilter()],
    });

    try
    {
        RecurringJob.AddOrUpdate<EscalateUnassignedLeadsJob>(
            "crm-escalate-unassigned-leads", job => job.RunAsync(CancellationToken.None), "*/5 * * * *");
        RecurringJob.AddOrUpdate<DailyFollowUpDigestJob>(
            "crm-daily-digest", job => job.RunAsync(CancellationToken.None), "30 7 * * *", new RecurringJobOptions { TimeZone = TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo") });
        RecurringJob.AddOrUpdate<OutboxDispatcherJob>(
            "outbox-dispatcher", job => job.RunAsync(CancellationToken.None), "*/1 * * * *");
        RecurringJob.AddOrUpdate<CleanupExpiredRefreshTokensJob>(
            "cleanup-refresh-tokens", job => job.RunAsync(CancellationToken.None), "0 3 * * *");
        RecurringJob.AddOrUpdate<PurgeInquirySpamJob>(
            "purge-inquiry-spam", job => job.RunAsync(CancellationToken.None), "15 3 * * *");
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex, "Hangfire recurring jobs were not registered. The database is probably not reachable yet.");
    }
}

await app.RunAsync();

/// <summary>Exposed so the integration tests can host the API with WebApplicationFactory.</summary>
public partial class Program;
