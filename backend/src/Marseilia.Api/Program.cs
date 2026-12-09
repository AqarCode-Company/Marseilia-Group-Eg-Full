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

// The public site is published into wwwroot as one prerendered document per static
// route (wwwroot/about/index.html and so on) plus the SPA shell. This host runs no Node
// process, so the fallback is what decides which document a clean URL gets:
//   1. a prerendered document for the route, served as it was built;
//   2. the SPA shell for a page the app's router declares and prerendering did not cover;
//   3. the app's own not-found document with a 404 for anything else.
// Serving the shell for every route made a crawler see the home page at every URL and
// answered 200 for addresses that do not exist, so (2) is a list - but a list nobody types:
// frontend/scripts/client-routes.mjs derives it from the app's own route table at build time
// and writes wwwroot/client-routes.json next to the shell. Adding a page to the router is the
// only edit a new route needs; this host never needs to know its name.
if (!app.Environment.IsDevelopment())
{
    var webRoot = app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot");
    var shellPath = Path.Combine(webRoot, "index.html");
    var notFoundPath = Path.Combine(webRoot, "404.html");

    // Derived from frontend/projects/public-site/src/app/app.routes.ts by
    // frontend/scripts/client-routes.mjs, which runs as part of `npm run build:public` and
    // writes the file next to the shell it describes.
    var clientRoutesManifest = Path.Combine(webRoot, "client-routes.json");
    string[] clientRenderedRoutes = [];
    if (File.Exists(clientRoutesManifest))
    {
        using var manifest = System.Text.Json.JsonDocument.Parse(File.ReadAllText(clientRoutesManifest));
        if (manifest.RootElement.TryGetProperty("routes", out var routes))
        {
            clientRenderedRoutes = routes.EnumerateArray()
                .Select(route => route.GetString())
                .Where(route => !string.IsNullOrWhiteSpace(route))
                .Select(route => route!)
                .ToArray();
        }
    }
    else
    {
        // A site deployed without the manifest still works: every page the app can render is
        // served the shell rather than the 404 document. The warning is what makes the missing
        // build step visible instead of quietly turning into a duplicate-content problem.
        app.Logger.LogWarning(
            "wwwroot/client-routes.json is missing; serving the SPA shell for every non-API path. Run `npm run build:public` so the route list travels with the site.");
    }

    var servesShellForEveryPage = clientRenderedRoutes.Length == 0;

    static Task SendDocumentAsync(HttpContext context, string file, int statusCode)
    {
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "text/html; charset=utf-8";
        context.Response.Headers.CacheControl = "no-cache";
        return context.Response.SendFileAsync(file);
    }

    app.MapFallback(async context =>
    {
        if (context.Request.Path.StartsWithSegments("/api") || context.Request.Path.StartsWithSegments("/scalar"))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        // The dashboard keeps its own shell for every path beneath it.
        if (context.Request.Path.StartsWithSegments("/dashboard"))
        {
            var dashboardShell = Path.Combine(webRoot, "dashboard", "index.html");
            await SendDocumentAsync(
                context,
                File.Exists(dashboardShell) ? dashboardShell : shellPath,
                File.Exists(dashboardShell) || File.Exists(shellPath)
                    ? StatusCodes.Status200OK
                    : StatusCodes.Status404NotFound);
            return;
        }

        var trimmed = (context.Request.Path.Value ?? "/").Trim('/');

        // The home page is the shell itself.
        if (trimmed.Length == 0)
        {
            await SendDocumentAsync(
                context,
                shellPath,
                File.Exists(shellPath) ? StatusCodes.Status200OK : StatusCodes.Status404NotFound);
            return;
        }

        if (trimmed.Length > 0)
        {
            var candidate = Path.GetFullPath(Path.Combine(webRoot, trimmed, "index.html"));
            if (candidate.StartsWith(Path.GetFullPath(webRoot) + Path.DirectorySeparatorChar, StringComparison.Ordinal)
                && File.Exists(candidate))
            {
                await SendDocumentAsync(context, candidate, StatusCodes.Status200OK);
                return;
            }
        }

        var firstSegment = trimmed.Split('/', 2)[0];
        if (servesShellForEveryPage
            || clientRenderedRoutes.Contains(firstSegment, StringComparer.OrdinalIgnoreCase))
        {
            await SendDocumentAsync(
                context,
                shellPath,
                File.Exists(shellPath) ? StatusCodes.Status200OK : StatusCodes.Status404NotFound);
            return;
        }

        var notFound = File.Exists(notFoundPath) ? notFoundPath : shellPath;
        if (!File.Exists(notFound))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        await SendDocumentAsync(context, notFound, StatusCodes.Status404NotFound);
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
