using Marseilia.Application.Common.Ports;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class NewsRepository(MarseiliaDbContext db) : INewsRepository
{
    public async Task<IReadOnlyList<NewsListRow>> GetPublishedAsync(int take, CancellationToken cancellationToken) =>
        await db.NewsArticles.AsNoTracking()
            .Where(a => a.IsPublished && !a.IsDeleted)
            .OrderByDescending(a => a.PublishedAtUtc)
            .ThenBy(a => a.SortOrder)
            .ThenBy(a => a.Id)
            .Take(take)
            .Select(a => new NewsListRow(
                a.Slug, a.TitleAr, a.TitleEn, a.ExcerptAr, a.HeroImageUrl, a.PublishedAtUtc))
            .ToListAsync(cancellationToken);

    public Task<NewsDetailRow?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken) =>
        db.NewsArticles.AsNoTracking()
            .Where(a => a.IsPublished && !a.IsDeleted && a.Slug == slug)
            .Select(a => new NewsDetailRow(
                a.Slug, a.TitleAr, a.TitleEn, a.ExcerptAr, a.BodyAr,
                a.HeroImageUrl, a.SourceUrl, a.PublishedAtUtc))
            .FirstOrDefaultAsync(cancellationToken);
}
