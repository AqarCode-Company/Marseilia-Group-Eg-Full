using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Admin;
using Marseilia.Application.Features.Admin.Media;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

/// <summary>
/// Property photos. The upload is multipart, but the application layer only ever sees a
/// stream: validation, re-encoding to WebP, EXIF stripping and storage all happen behind
/// the port, so swapping local disk for a bucket changes nothing above it.
/// </summary>
[ApiController]
[Route("api/v1/admin/properties/{propertyId:long}/media")]
[Authorize(Policy = Permissions.PropertiesWrite)]
[EnableRateLimiting("admin")]
public sealed class AdminPropertyMediaController(
    IUseCaseHandler<long, IReadOnlyList<PropertyMediaItem>> list,
    IUseCaseHandler<UploadPropertyMediaRequest, PropertyMediaItem> upload,
    IUseCaseHandler<DeletePropertyMediaRequest, bool> delete,
    IUseCaseHandler<ReorderPropertyMediaRequest, IReadOnlyList<PropertyMediaItem>> reorder,
    IUseCaseHandler<SetMediaAltRequest, IReadOnlyList<PropertyMediaItem>> setAlt) : ControllerBase
{
    private const long MaxUploadBytes = 8 * 1024 * 1024;

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<PropertyMediaItem>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<PropertyMediaItem>>> List(long propertyId, CancellationToken cancellationToken)
    {
        var result = await list.HandleAsync(propertyId, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>One file per request: a failed fifth photo must not lose the first four.</summary>
    [HttpPost]
    [RequestSizeLimit(MaxUploadBytes + 1024)]
    [ProducesResponseType(typeof(PropertyMediaItem), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<PropertyMediaItem>> Upload(
        long propertyId,
        [FromForm] IFormFile file,
        [FromForm] string? altAr,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return this.ToProblem(Marseilia.Domain.Common.Error.Validation("file", "ارفع صورة أولاً"));
        }

        if (file.Length > MaxUploadBytes)
        {
            return this.ToProblem(Marseilia.Domain.Common.Error.Validation("file", "أقصى حجم للصورة ٨ ميجا"));
        }

        await using var stream = file.OpenReadStream();
        var request = new UploadPropertyMediaRequest(propertyId, stream, file.FileName, file.ContentType, altAr);
        var result = await upload.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/properties/{propertyId}/media/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    [HttpDelete("{mediaId:long}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(long propertyId, long mediaId, CancellationToken cancellationToken)
    {
        var result = await delete.HandleAsync(new DeletePropertyMediaRequest(propertyId, mediaId), cancellationToken);
        return result.IsSuccess ? NoContent() : this.ToProblem(result.Error);
    }

    /// <summary>The first id in the list becomes the primary photo, the one WhatsApp previews.</summary>
    [HttpPut("order")]
    [ProducesResponseType(typeof(IReadOnlyList<PropertyMediaItem>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<IReadOnlyList<PropertyMediaItem>>> Reorder(
        long propertyId,
        [FromBody] ReorderMediaBody body,
        CancellationToken cancellationToken)
    {
        var result = await reorder.HandleAsync(
            new ReorderPropertyMediaRequest(propertyId, body.MediaIds ?? []),
            cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpPatch("{mediaId:long}/alt")]
    [ProducesResponseType(typeof(IReadOnlyList<PropertyMediaItem>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<PropertyMediaItem>>> SetAlt(
        long propertyId,
        long mediaId,
        [FromBody] SetAltBody body,
        CancellationToken cancellationToken)
    {
        var result = await setAlt.HandleAsync(new SetMediaAltRequest(propertyId, mediaId, body.AltAr), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}

public sealed record ReorderMediaBody(IReadOnlyList<long>? MediaIds);

public sealed record SetAltBody(string? AltAr);
