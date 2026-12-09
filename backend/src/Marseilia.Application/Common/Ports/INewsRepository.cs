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

/// <summary>The stories the office has published, newest publication date first.</summary>
public interface INewsRepository
{
    Task<IReadOnlyList<NewsListRow>> GetPublishedAsync(int take, CancellationToken cancellationToken);

    Task<NewsDetailRow?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken);
}
