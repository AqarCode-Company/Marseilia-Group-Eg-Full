using Marseilia.Domain.News;

namespace Marseilia.Application.Common.Ports;

/// <summary>A published story as the archive lists it.</summary>
public sealed record NewsListRow(
    string Slug,
    string TitleAr,
    string? TitleEn,
    string? ExcerptAr,
    string? HeroImageUrl,
    DateTimeOffset PublishedAtUtc);

/// <summary>A published story with its body and the page it came from.</summary>
public sealed record NewsDetailRow(
    string Slug,
    string TitleAr,
    string? TitleEn,
    string? ExcerptAr,
    string? BodyAr,
    string? HeroImageUrl,
    string? SourceUrl,
    DateTimeOffset PublishedAtUtc);

/// <summary>
/// A story as the office manages it: drafts included, with the row version the write has to echo.
/// The published rows above are what the public site reads; these are what the dashboard reads.
/// </summary>
public sealed record AdminNewsRow(
    int Id,
    string Slug,
    string TitleAr,
    string? TitleEn,
    string? ExcerptAr,
    string? SourceUrl,
    DateTimeOffset PublishedAtUtc,
    bool IsPublished,
    short SortOrder,
    string VerificationStatus,
    DateTimeOffset UpdatedAtUtc,
    string RowVersion);

/// <summary>The stories the office has published, newest publication date first.</summary>
public interface INewsRepository
{
    Task<IReadOnlyList<NewsListRow>> GetPublishedAsync(int take, CancellationToken cancellationToken);

    Task<NewsDetailRow?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken);

    /// <summary>Every story, drafts first-class, newest original publication date first.</summary>
    Task<IReadOnlyList<AdminNewsRow>> GetForAdminAsync(CancellationToken cancellationToken);

    Task<AdminNewsRow?> GetForAdminAsync(int id, CancellationToken cancellationToken);

    /// <summary>The tracked entity a write changes.</summary>
    Task<NewsArticle?> GetForUpdateAsync(int id, CancellationToken cancellationToken);

    /// <summary>One story as it stands, for the editor to load. Read-only.</summary>
    Task<NewsArticle?> GetDetailAsync(int id, CancellationToken cancellationToken);

    /// <summary>Whether a story already holds this address. The archive's slugs are unique.</summary>
    Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken);

    void Add(NewsArticle article);
}
