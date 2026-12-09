using Marseilia.Domain.Common;
using Microsoft.AspNetCore.Mvc;

namespace Marseilia.Api.Middleware;

/// <summary>
/// Maps a domain <see cref="Error"/> to the documented status code and one error shape.
/// Every 4xx carries a code and a traceId, so the frontend maps an error to Arabic
/// copy without parsing prose.
/// </summary>
public static class ResultsExtensions
{
    public static ActionResult ToProblem(this ControllerBase controller, Error error)
    {
        var status = error.Code switch
        {
            "not_found" => StatusCodes.Status404NotFound,
            "forbidden" => StatusCodes.Status403Forbidden,
            "unauthenticated" or "invalid_credentials" or "token_reuse" => StatusCodes.Status401Unauthorized,
            "locked" => StatusCodes.Status423Locked,
            "validation_failed" => StatusCodes.Status422UnprocessableEntity,
            "invalid_transition" or "duplicate" or "concurrency_conflict" or "has_open_leads"
                => StatusCodes.Status409Conflict,
            "rate_limited" => StatusCodes.Status429TooManyRequests,
            _ => StatusCodes.Status400BadRequest,
        };

        var problem = new ProblemDetails
        {
            Status = status,
            Title = status switch
            {
                404 => "Not found",
                403 => "Forbidden",
                401 => "Unauthenticated",
                422 => "One or more validation errors occurred.",
                409 => "Conflict",
                _ => "Bad request",
            },
            Detail = error.Message,
            Instance = controller.Request.Path,
        };

        problem.Extensions["code"] = error.Code;
        problem.Extensions["traceId"] = controller.HttpContext.TraceIdentifier;

        if (error.FieldErrors is { Count: > 0 })
        {
            problem.Extensions["errors"] = error.FieldErrors;
        }

        return controller.StatusCode(status, problem);
    }
}
