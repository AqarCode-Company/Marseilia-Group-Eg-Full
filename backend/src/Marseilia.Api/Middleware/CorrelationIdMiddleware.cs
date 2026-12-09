using Serilog.Context;

namespace Marseilia.Api.Middleware;

/// <summary>
/// Accepts X-Request-Id or generates one, puts it in the log scope and echoes it in the
/// response. The Angular error toast shows it, so a user can quote it on the phone.
/// </summary>
public sealed class CorrelationIdMiddleware(RequestDelegate next)
{
    public const string HeaderName = "X-Request-Id";

    public async Task InvokeAsync(HttpContext context)
    {
        var correlationId = context.Request.Headers.TryGetValue(HeaderName, out var incoming) &&
                            !string.IsNullOrWhiteSpace(incoming)
            ? incoming.ToString()
            : Guid.NewGuid().ToString("N");

        context.TraceIdentifier = correlationId;
        context.Response.Headers[HeaderName] = correlationId;

        using (LogContext.PushProperty("TraceId", correlationId))
        {
            await next(context);
        }
    }
}
