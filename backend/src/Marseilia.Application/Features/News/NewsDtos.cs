namespace Marseilia.Application.Features.News;

/// <summary>
/// A story as the archive lists it. The date is the group's original publication date, sent as a
/// full timestamp so the client can show it in the reader's own timezone without guessing.
/// </summary>
public sealed record NewsSummaryResponse(
    string Slug,
    string TitleAr,
    string? TitleEn,
    string? ExcerptAr,
    string? HeroImageUrl,
    DateTimeOffset PublishedAtUtc);

public sealed record NewsDetailResponse(
    string Slug,
    string TitleAr,
    string? TitleEn,
    string? ExcerptAr,
    string? BodyAr,
    string? HeroImageUrl,
    string? SourceUrl,
    DateTimeOffset PublishedAtUtc);

/// <summary>How many stories the archive may return. A cap, not a page: the archive is small.</summary>
public sealed record ListNewsQuery(int Take = 50);

public sealed record GetNewsBySlugQuery(string Slug);
