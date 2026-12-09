using System.Text;
using System.Threading.RateLimiting;
using Marseilia.Api.Auth;
using Marseilia.Application.Common.Ports;
using Marseilia.Infrastructure;
using Marseilia.Infrastructure.Options;
using Marseilia.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;

namespace Marseilia.Api;

public static class ServiceCollectionExtensions
{
    /// <summary>Options are validated at startup, so a bad deploy fails at boot.</summary>
    public static IServiceCollection AddMarseiliaOptions(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .Validate(o => o.SigningKey.Length >= 32, "Jwt:SigningKey must be at least 32 characters")
            .Validate(o => o.Issuer.Length > 0 && o.Audience.Length > 0, "Jwt:Issuer and Jwt:Audience are required")
            .ValidateOnStart();

        services.AddOptions<StorageOptions>()
            .Bind(configuration.GetSection(StorageOptions.SectionName))
            .Validate(o => o.Provider != "Local" || !string.IsNullOrWhiteSpace(o.LocalRoot),
                "Storage:LocalRoot is required when Storage:Provider is Local")
            .ValidateOnStart();

        return services;
    }

    /// <summary>
    /// JWT bearer validation plus one policy per permission code. The access token is
    /// short-lived; the refresh token lives in an HttpOnly cookie scoped to /api/v1/auth.
    /// </summary>
    public static IServiceCollection AddMarseiliaAuth(this IServiceCollection services, IConfiguration configuration)
    {
        var jwt = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SigningKey)),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30),
                    NameClaimType = "name",
                    RoleClaimType = "role",
                };
            });

        var authorization = services.AddAuthorizationBuilder();

        foreach (var permission in Permissions.All)
        {
            authorization.AddPolicy(permission, policy => policy
                .RequireAuthenticatedUser()
                .RequireClaim("perm", permission));
        }

        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUser, CurrentUser>();

        return services;
    }

    /// <summary>
    /// Controllers, ProblemDetails, OpenAPI, CORS and the rate limits from
    /// 04_api_contracts.md. No CAPTCHA in v1: it costs conversion on a 3G phone.
    /// </summary>
    public static IServiceCollection AddMarseiliaApi(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddControllers();

        // Model binding runs before any validator, and its own 400 carries the framework's English
        // text ("The Phone field is required."). Nothing on this API answers an Arabic visitor in
        // English, so that response is replaced with the shape the validators produce.
        services.Configure<Microsoft.AspNetCore.Mvc.ApiBehaviorOptions>(options =>
        {
            options.InvalidModelStateResponseFactory = context =>
            {
                static string Camel(string key) =>
                    string.IsNullOrEmpty(key) ? string.Empty : char.ToLowerInvariant(key[0]) + key[1..];

                static string Label(string field) => field switch
                {
                    "fullName" => "الاسم بالكامل",
                    "email" => "الإيميل",
                    "phone" => "رقم الموبايل",
                    "password" => "كلمة السر",
                    "title" => "العنوان",
                    "bodyHtml" => "النص",
                    "rawToken" => "رمز الجلسة",
                    _ => "الحقل",
                };

                var fields = new Dictionary<string, string[]>(StringComparer.OrdinalIgnoreCase);
                foreach (var entry in context.ModelState)
                {
                    var errors = entry.Value?.Errors;
                    if (errors is null || errors.Count == 0)
                    {
                        continue;
                    }

                    var field = Camel(entry.Key.Split('.').Last());
                    // A body that failed to bind reports itself under the whole-request key; the
                    // field errors that came with it are the ones worth showing.
                    if (field is "" or "request" or "$")
                    {
                        continue;
                    }

                    var missing = errors.Any(e => e.ErrorMessage.Contains("required", StringComparison.OrdinalIgnoreCase))
                                  || entry.Value?.RawValue is null;
                    var message = missing
                        ? $"«{Label(field)}» مطلوب"
                        : $"«{Label(field)}» مش مكتوب صح";
                    fields[field] = [message];
                }

                var detail = fields.Values.SelectMany(v => v).FirstOrDefault()
                             ?? "البيانات المرسلة ناقصة أو مش مكتوبة صح.";
                var payload = new
                {
                    type = "https://httpstatuses.io/422",
                    title = "One or more validation errors occurred.",
                    status = StatusCodes.Status422UnprocessableEntity,
                    detail,
                    instance = context.HttpContext.Request.Path.Value,
                    code = "validation_failed",
                    errors = fields,
                };

                return new Microsoft.AspNetCore.Mvc.ObjectResult(payload)
                {
                    StatusCode = StatusCodes.Status422UnprocessableEntity,
                };
            };
        });

        services.AddProblemDetails();
        services.AddOpenApi();

        services.AddCors(options => options.AddPolicy("frontends", policy => policy
            .WithOrigins(configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:4200"])
            .AllowAnyHeader()
            .AllowAnyMethod()
            .WithExposedHeaders("X-Request-Id")));

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, cancellationToken) =>
            {
                context.HttpContext.Response.Headers.RetryAfter = "60";
                await context.HttpContext.Response.WriteAsJsonAsync(
                    new { code = "rate_limited", message = "حاول تاني بعد شوية" },
                    cancellationToken);
            };

            options.AddPolicy("public-read", context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1) }));

            options.AddPolicy("public-inquiry", context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(10) }));

            options.AddPolicy("auth-login", context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(15) }));

            options.AddPolicy("admin", context => RateLimitPartition.GetFixedWindowLimiter(
                context.User.FindFirst("sub")?.Value ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 600, Window = TimeSpan.FromMinutes(1) }));
        });

        services.AddHealthChecks()
            .AddDbContextCheck<MarseiliaDbContext>("database", tags: ["ready"]);

        return services;
    }
}
