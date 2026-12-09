using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.News;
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

    public async Task<IReadOnlyList<AdminNewsRow>> GetForAdminAsync(CancellationToken cancellationToken) =>
        await db.NewsArticles.AsNoTracking()
            .Where(a => !a.IsDeleted)
            .OrderByDescending(a => a.PublishedAtUtc)
            .ThenBy(a => a.SortOrder)
            .ThenBy(a => a.Id)
            .Select(a => new AdminNewsRow(
                a.Id, a.Slug, a.TitleAr, a.TitleEn, a.ExcerptAr, a.SourceUrl, a.PublishedAtUtc,
                a.IsPublished, a.SortOrder, a.VerificationStatus.ToCode(), a.UpdatedAtUtc,
                Convert.ToBase64String(a.RowVersion)))
            .ToListAsync(cancellationToken);

    public Task<AdminNewsRow?> GetForAdminAsync(int id, CancellationToken cancellationToken) =>
        db.NewsArticles.AsNoTracking()
            .Where(a => a.Id == id && !a.IsDeleted)
            .Select(a => new AdminNewsRow(
                a.Id, a.Slug, a.TitleAr, a.TitleEn, a.ExcerptAr, a.SourceUrl, a.PublishedAtUtc,
                a.IsPublished, a.SortOrder, a.VerificationStatus.ToCode(), a.UpdatedAtUtc,
                Convert.ToBase64String(a.RowVersion)))
            .FirstOrDefaultAsync(cancellationToken);

    public Task<NewsArticle?> GetDetailAsync(int id, CancellationToken cancellationToken) =>
        db.NewsArticles.AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken);

    public Task<NewsArticle?> GetForUpdateAsync(int id, CancellationToken cancellationToken) =>
        db.NewsArticles.FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken) =>
        db.NewsArticles.AnyAsync(
            a => a.Slug == slug && (exceptId == null || a.Id != exceptId),
            cancellationToken);

    public void Add(NewsArticle article) => db.NewsArticles.Add(article);
}
