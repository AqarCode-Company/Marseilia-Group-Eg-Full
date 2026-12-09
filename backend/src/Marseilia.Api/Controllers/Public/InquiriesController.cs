using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Inquiries.CreateInquiry;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Public;

[ApiController]
[Route("api/v1/public/inquiries")]
public sealed class InquiriesController(IUseCaseHandler<CreateInquiryRequest, CreateInquiryResponse> handler)
    : ControllerBase
{
    /// <summary>
    /// The visitor-to-lead write. Consent is required, the Idempotency-Key makes a double
    /// submit return the original reference, and a caught bot still gets a 201 so it
    /// cannot tell it was discarded.
    /// </summary>
    [HttpPost]
    [EnableRateLimiting("public-inquiry")]
    [ProducesResponseType(typeof(CreateInquiryResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(CreateInquiryResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<CreateInquiryResponse>> Create(
        [FromBody] CreateInquiryRequest request,
        [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey,
        CancellationToken cancellationToken)
    {
        var result = await handler.HandleAsync(request with { IdempotencyKey = idempotencyKey }, cancellationToken);
        if (!result.IsSuccess)
        {
            return this.ToProblem(result.Error);
        }

        if (result.Value.IsDuplicate)
        {
            return Ok(result.Value);
        }

        return Created($"/api/v1/public/inquiries/{result.Value.InquiryReference}", result.Value);
    }
}
