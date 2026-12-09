using Marseilia.Domain.Common;
using Marseilia.Domain.Content;

namespace Marseilia.Application.Features.Content;

/// <summary>
/// A block is one row per key and language. The Arabic row is the source and carries a body;
/// an English row is optional and may be empty, in which case the public site falls back to Arabic.
/// </summary>
public sealed record ContentBlockResponse(
    int Id,
    string Key,
    string Locale,
    string? Title,
    string? BodyHtml,
    bool IsPublished,
    string VerificationStatus,
    DateTimeOffset UpdatedAtUtc)
{
    public static ContentBlockResponse From(ContentBlock b) =>
        new(b.Id, b.BlockKey, b.Locale, b.Title, b.BodyHtml, b.IsPublished, b.VerificationStatus.ToCode(), b.UpdatedAtUtc);
}

public sealed record ListContentBlocksQuery(string? Key);

public sealed record GetContentBlockQuery(int Id);

public sealed record CreateContentBlockRequest(
    string Key,
    string? Locale,
    string? Title,
    string? BodyHtml,
    bool IsPublished,
    string? VerificationStatus);

/// <summary>
/// Key and locale are accepted only so a client that sends them back unchanged still works;
/// a different value is rejected because the key is immutable after creation.
/// </summary>
public sealed record UpdateContentBlockRequest(
    int Id,
    string? Key,
    string? Locale,
    string? Title,
    string? BodyHtml,
    bool IsPublished,
    string? VerificationStatus);

public sealed record DeleteContentBlockRequest(int Id);
