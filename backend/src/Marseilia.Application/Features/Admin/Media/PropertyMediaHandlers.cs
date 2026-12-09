using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Properties;

namespace Marseilia.Application.Features.Admin.Media;

/// <summary>
/// One uploaded file. The stream is passed in rather than an IFormFile so the application
/// layer never learns what a multipart request is.
/// </summary>
public sealed record UploadPropertyMediaRequest(
    long PropertyId,
    Stream Content,
    string FileName,
    string? ContentType,
    string? AltAr);

public sealed record DeletePropertyMediaRequest(long PropertyId, long MediaId);

public sealed record ReorderPropertyMediaRequest(long PropertyId, IReadOnlyList<long> OrderedMediaIds);

public sealed record SetMediaAltRequest(long PropertyId, long MediaId, string? AltAr);

/// <summary>
/// Re-encodes the upload into three WebP widths, stores them under the property's key,
/// and writes one metadata row. A phone photo's EXIF never reaches storage: the processor
/// strips it, which is the difference between a listing and a leak of the seller's address.
/// </summary>
public sealed class UploadPropertyMediaHandler(
    IPropertyRepository properties,
    IImageProcessor imageProcessor,
    IMediaStorage storage,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<UploadPropertyMediaRequest, PropertyMediaItem>
{
    public async Task<Result<PropertyMediaItem>> HandleAsync(
        UploadPropertyMediaRequest request,
        CancellationToken cancellationToken)
    {
        var property = await properties.GetForUpdateAsync(request.PropertyId, cancellationToken);
        if (property is null)
        {
            return Result<PropertyMediaItem>.Failure(Error.NotFound("العقار غير موجود"));
        }

        if (property.Media.Count >= 20)
        {
            return Result<PropertyMediaItem>.Failure(Error.Validation("media", "الحد الأقصى ٢٠ صورة للعقار"));
        }

        ProcessedImage processed;
        try
        {
            processed = await imageProcessor.ProcessAsync(request.Content, cancellationToken);
        }
        catch (UnsupportedMediaException ex)
        {
            return Result<PropertyMediaItem>.Failure(Error.Validation("media", ex.Message));
        }

        var baseKey = $"properties/{property.Id}/{Guid.NewGuid():N}";
        await SaveVariantAsync(storage, baseKey, 400, processed.Width400, cancellationToken);
        await SaveVariantAsync(storage, baseKey, 800, processed.Width800, cancellationToken);
        await SaveVariantAsync(storage, baseKey, 1600, processed.Width1600, cancellationToken);

        var nextOrder = property.Media.Count == 0 ? (short)0 : (short)(property.Media.Max(m => m.SortOrder) + 1);
        var media = new PropertyMedia
        {
            PropertyId = property.Id,
            StorageKey = $"{baseKey}.webp",
            ContentType = processed.ContentType,
            ByteSize = processed.Width1600.Length,
            Width = processed.Width,
            Height = processed.Height,
            SortOrder = nextOrder,
            IsPrimary = property.Media.Count == 0,
            AltAr = string.IsNullOrWhiteSpace(request.AltAr) ? null : request.AltAr.Trim(),
            CreatedAtUtc = clock.UtcNow,
            CreatedByUserId = currentUser.UserId,
        };

        property.AddMedia(media);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<PropertyMediaItem>.Success(ToItem(media, storage));
    }

    private static async Task SaveVariantAsync(
        IMediaStorage storage,
        string baseKey,
        int width,
        byte[] bytes,
        CancellationToken cancellationToken)
    {
        await using var stream = new MemoryStream(bytes, writable: false);
        await storage.SaveAsync($"{baseKey}-{width}.webp", stream, "image/webp", cancellationToken);
    }

    internal static PropertyMediaItem ToItem(PropertyMedia media, IMediaStorage storage) =>
        new(media.Id, storage.GetPublicUrl(media.StorageKey, 800), media.AltAr, media.SortOrder, media.IsPrimary, media.Width, media.Height);
}

public sealed class DeletePropertyMediaHandler(
    IPropertyRepository properties,
    IMediaStorage storage,
    IUnitOfWork unitOfWork) : IUseCaseHandler<DeletePropertyMediaRequest, bool>
{
    public async Task<Result<bool>> HandleAsync(DeletePropertyMediaRequest request, CancellationToken cancellationToken)
    {
        var property = await properties.GetForUpdateAsync(request.PropertyId, cancellationToken);
        if (property is null)
        {
            return Result<bool>.Failure(Error.NotFound("العقار غير موجود"));
        }

        var media = property.Media.FirstOrDefault(m => m.Id == request.MediaId);
        if (media is null)
        {
            return Result<bool>.Failure(Error.NotFound("الصورة غير موجودة على العقار ده"));
        }

        var removed = property.RemoveMedia(request.MediaId);
        if (removed.IsFailure)
        {
            return Result<bool>.Failure(removed.Error);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        // The rows are gone; a missing file is not worth failing the request over.
        foreach (var width in new[] { 400, 800, 1600 })
        {
            var name = Path.GetFileNameWithoutExtension(media.StorageKey);
            var directory = Path.GetDirectoryName(media.StorageKey)?.Replace('\\', '/') ?? string.Empty;
            var key = string.IsNullOrEmpty(directory) ? $"{name}-{width}.webp" : $"{directory}/{name}-{width}.webp";
            await storage.DeleteAsync(key, cancellationToken);
        }

        return Result<bool>.Success(true);
    }
}

public sealed class ReorderPropertyMediaHandler(
    IPropertyRepository properties,
    IMediaStorage storage,
    IUnitOfWork unitOfWork) : IUseCaseHandler<ReorderPropertyMediaRequest, IReadOnlyList<PropertyMediaItem>>
{
    public async Task<Result<IReadOnlyList<PropertyMediaItem>>> HandleAsync(
        ReorderPropertyMediaRequest request,
        CancellationToken cancellationToken)
    {
        var property = await properties.GetForUpdateAsync(request.PropertyId, cancellationToken);
        if (property is null)
        {
            return Result<IReadOnlyList<PropertyMediaItem>>.Failure(Error.NotFound("العقار غير موجود"));
        }

        var reordered = property.ReorderMedia(request.OrderedMediaIds);
        if (reordered.IsFailure)
        {
            return Result<IReadOnlyList<PropertyMediaItem>>.Failure(reordered.Error);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        IReadOnlyList<PropertyMediaItem> items = property.Media
            .OrderBy(m => m.SortOrder)
            .Select(m => UploadPropertyMediaHandler.ToItem(m, storage))
            .ToList();

        return Result<IReadOnlyList<PropertyMediaItem>>.Success(items);
    }
}

public sealed class SetMediaAltHandler(
    IPropertyRepository properties,
    IMediaStorage storage,
    IUnitOfWork unitOfWork) : IUseCaseHandler<SetMediaAltRequest, IReadOnlyList<PropertyMediaItem>>
{
    public async Task<Result<IReadOnlyList<PropertyMediaItem>>> HandleAsync(
        SetMediaAltRequest request,
        CancellationToken cancellationToken)
    {
        var property = await properties.GetForUpdateAsync(request.PropertyId, cancellationToken);
        if (property is null)
        {
            return Result<IReadOnlyList<PropertyMediaItem>>.Failure(Error.NotFound("العقار غير موجود"));
        }

        var result = property.SetMediaAlt(request.MediaId, request.AltAr);
        if (result.IsFailure)
        {
            return Result<IReadOnlyList<PropertyMediaItem>>.Failure(result.Error);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        IReadOnlyList<PropertyMediaItem> items = property.Media
            .OrderBy(m => m.SortOrder)
            .Select(m => UploadPropertyMediaHandler.ToItem(m, storage))
            .ToList();

        return Result<IReadOnlyList<PropertyMediaItem>>.Success(items);
    }
}

public sealed class GetPropertyMediaHandler(IPropertyRepository properties, IMediaStorage storage)
    : IUseCaseHandler<long, IReadOnlyList<PropertyMediaItem>>
{
    public async Task<Result<IReadOnlyList<PropertyMediaItem>>> HandleAsync(long request, CancellationToken cancellationToken)
    {
        var property = await properties.GetForUpdateAsync(request, cancellationToken);
        if (property is null)
        {
            return Result<IReadOnlyList<PropertyMediaItem>>.Failure(Error.NotFound("العقار غير موجود"));
        }

        IReadOnlyList<PropertyMediaItem> items = property.Media
            .OrderBy(m => m.SortOrder)
            .Select(m => UploadPropertyMediaHandler.ToItem(m, storage))
            .ToList();

        return Result<IReadOnlyList<PropertyMediaItem>>.Success(items);
    }
}
