using Marseilia.Api;
using Marseilia.Api.Middleware;
using Marseilia.Application;
using Marseilia.Infrastructure;
using Marseilia.Infrastructure.Jobs;
using Hangfire;
using Microsoft.Extensions.FileProviders;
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

// Property photographs live outside wwwroot, so the storage root is mounted at /media.
// Without this the upload succeeds and every image on the site is a broken link: the
// files are on disk and nothing serves them. Storage:PublicBaseUrl is a path ("/media")
// for the same reason, so the URL works on whichever host the API runs on.
if (string.Equals(app.Configuration["Storage:Provider"] ?? "Local", "Local", StringComparison.OrdinalIgnoreCase))
{
    var mediaRoot = Path.GetFullPath(Path.Combine(
        app.Environment.ContentRootPath,
        app.Configuration["Storage:LocalRoot"] ?? "media-uploads"));

    // A read-only or missing directory must not stop the API from starting: the site and
    // the dashboard are worth more than the photo route, and the failure is logged instead.
    try
    {
        Directory.CreateDirectory(mediaRoot);

        app.UseStaticFiles(new StaticFileOptions
        {
            FileProvider = new PhysicalFileProvider(mediaRoot),
            RequestPath = "/media",
            OnPrepareResponse = context =>
            {
                // A re-uploaded photo gets a new name, so the old one can be cached hard.
                context.Context.Response.Headers.CacheControl = "public,max-age=604800";
                context.Context.Response.Headers["X-Content-Type-Options"] = "nosniff";
            },
        });
    }
    catch (Exception ex)
    {
        app.Logger.LogError(ex, "The media directory {MediaRoot} could not be served at /media.", mediaRoot);
    }
}

// The public site is published into this app's wwwroot, so one site serves the API and
// the SPA. Development keeps the Angular dev server as the frontend.
if (!app.Environment.IsDevelopment())
{
    app.UseDefaultFiles();
    app.UseStaticFiles(new StaticFileOptions
    {
        OnPrepareResponse = context =>
        {
            var name = context.File.Name;
            var hashed = System.Text.RegularExpressions.Regex.IsMatch(
                name, "-[A-Za-z0-9_]{6,}\\.(js|css|woff2?|ttf|otf|svg|png|jpe?g|webp|avif|ico)$");
            context.Context.Response.Headers.CacheControl = hashed
                ? "public,max-age=31536000,immutable"
                : "no-cache";
        },
    });

    // A bare /dashboard would otherwise fall through to the public SPA fallback and
    // show the public shell (and its 404 page). Send it to the dashboard's own root.
    app.Use(async (context, next) =>
    {
        if (context.Request.Path.Equals("/dashboard", StringComparison.OrdinalIgnoreCase))
        {
            context.Response.Redirect("/dashboard/" + context.Request.QueryString, permanent: false);
            return;
        }

        await next();
    });
}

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

// Client-side routes resolve to the SPA shell; anything under /api or /scalar that no
// controller matched stays a 404 instead of being answered with HTML.
if (!app.Environment.IsDevelopment())
{
    app.MapFallback(async context =>
    {
        if (context.Request.Path.StartsWithSegments("/api") || context.Request.Path.StartsWithSegments("/scalar"))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        var webRoot = app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
        var index = context.Request.Path.StartsWithSegments("/dashboard")
            ? Path.Combine(webRoot, "dashboard", "index.html")
            : Path.Combine(webRoot, "index.html");

        if (!File.Exists(index))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        context.Response.ContentType = "text/html; charset=utf-8";
        context.Response.Headers.CacheControl = "no-cache";
        await context.Response.SendFileAsync(index);
    });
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
