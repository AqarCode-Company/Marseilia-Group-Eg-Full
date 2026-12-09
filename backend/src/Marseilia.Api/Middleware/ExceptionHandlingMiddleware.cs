using Marseilia.Application.Common.Ports;
using Marseilia.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;

namespace Marseilia.Api.Middleware;

/// <summary>
/// The last resort: one ProblemDetails shape for anything that escapes a controller,
/// with the detail in the log only. A 500 body never contains a stack trace.
/// </summary>
public sealed class ExceptionHandlingMiddleware(
    RequestDelegate next,
    ILogger<ExceptionHandlingMiddleware> logger,
    IHostEnvironment environment)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (ConcurrencyConflictException ex)
        {
            await WriteAsync(context, 409, "concurrency_conflict", ex.Message);
        }
        catch (UnsupportedMediaException ex)
        {
            await WriteAsync(context, 415, "unsupported_media_type", ex.Message);
        }
        catch (BadHttpRequestException ex)
        {
            await WriteAsync(context, 400, "bad_request", ex.Message);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled exception on {Method} {Path}", context.Request.Method, context.Request.Path);
            var detail = environment.IsDevelopment() ? ex.Message : "حصل خطأ غير متوقع، جرّب تاني";
            await WriteAsync(context, 500, "internal_error", detail);
        }
    }

    private static async Task WriteAsync(HttpContext context, int status, string code, string detail)
    {
        if (context.Response.HasStarted)
        {
            return;
        }

        context.Response.Clear();
        context.Response.StatusCode = status;

        var problem = new ProblemDetails
        {
            Status = status,
            Title = status switch
            {
                409 => "Conflict",
                415 => "Unsupported media type",
                400 => "Bad request",
                _ => "Internal server error",
            },
            Detail = detail,
            Instance = context.Request.Path,
        };

        problem.Extensions["code"] = code;
        problem.Extensions["traceId"] = context.TraceIdentifier;

        await context.Response.WriteAsJsonAsync(problem, options: null, contentType: "application/problem+json");
    }
}
