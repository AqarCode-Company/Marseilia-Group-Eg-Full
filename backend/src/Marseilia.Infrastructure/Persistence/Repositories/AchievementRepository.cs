using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Achievements;
using Marseilia.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class AchievementRepository(MarseiliaDbContext db) : IAchievementRepository
{
    public async Task<IReadOnlyList<AchievementRow>> GetPublishedAsync(CancellationToken cancellationToken) =>
        await AchievementOrder.InDisplayOrder(
                db.Achievements.AsNoTracking().Where(a => a.IsPublished && !a.IsDeleted))
            .Select(a => new AchievementRow(
                a.Slug, a.NameAr, a.NameEn, a.Kind,
                a.LocationLineAr, a.DescriptionAr, a.SourceUrl, a.SortOrder,
                a.ProjectId == null
                    ? null
                    : db.Projects.Where(p => p.Id == a.ProjectId).Select(p => p.Slug).FirstOrDefault()))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<AchievementAdminRow>> GetForAdminAsync(CancellationToken cancellationToken) =>
        await AchievementOrder.InDisplayOrder(
                db.Achievements.AsNoTracking().Where(a => !a.IsDeleted))
            .Select(a => new AchievementAdminRow(
                a.Id, a.Slug, a.NameAr, a.NameEn, a.Kind, a.LocationLineAr, a.DescriptionAr,
                a.SourceUrl, a.ImageUrl, a.ImageRightsNote, a.SortOrder, a.IsPublished,
                a.VerificationStatus.ToCode(), a.LastVerifiedAtUtc, a.UpdatedAtUtc,
                Convert.ToBase64String(a.RowVersion), a.ProjectId,
                a.ProjectId == null
                    ? null
                    : db.Projects.Where(p => p.Id == a.ProjectId).Select(p => p.NameAr).FirstOrDefault()))
            .ToListAsync(cancellationToken);

    public Task<AchievementAdminRow?> GetForAdminAsync(int id, CancellationToken cancellationToken) =>
        db.Achievements.AsNoTracking()
            .Where(a => a.Id == id && !a.IsDeleted)
            .Select(a => new AchievementAdminRow(
                a.Id, a.Slug, a.NameAr, a.NameEn, a.Kind, a.LocationLineAr, a.DescriptionAr,
                a.SourceUrl, a.ImageUrl, a.ImageRightsNote, a.SortOrder, a.IsPublished,
                a.VerificationStatus.ToCode(), a.LastVerifiedAtUtc, a.UpdatedAtUtc,
                Convert.ToBase64String(a.RowVersion), a.ProjectId,
                a.ProjectId == null
                    ? null
                    : db.Projects.Where(p => p.Id == a.ProjectId).Select(p => p.NameAr).FirstOrDefault()))
            .FirstOrDefaultAsync(cancellationToken);

    public Task<Achievement?> GetForUpdateAsync(int id, CancellationToken cancellationToken) =>
        db.Achievements.FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted, cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken) =>
        db.Achievements.AnyAsync(
            a => a.Slug == slug && (exceptId == null || a.Id != exceptId),
            cancellationToken);

    /// <summary>
    /// The neighbour in the order the office sees: sort order first, then the name, then the id, so
    /// a move swaps with the row that is actually drawn next to this one rather than with a row
    /// that merely carries an equal sort order. The order and the "before" comparison come from
    /// <see cref="AchievementOrder"/>, which the list queries use too: an order written twice
    /// drifts, and a move then lands somewhere other than where the office clicked.
    /// </summary>
    public async Task<Achievement?> GetNeighbourAsync(int id, bool moveUp, CancellationToken cancellationToken)
    {
        var current = await db.Achievements.AsNoTracking()
            .Where(a => a.Id == id && !a.IsDeleted)
            .Select(a => new { a.Id, a.SortOrder, a.NameAr })
            .FirstOrDefaultAsync(cancellationToken);
        if (current is null)
        {
            return null;
        }

        // Tracked on purpose: the handler changes this row's sort order and saves it.
        return await AchievementOrder
            .Neighbour(
                db.Achievements.Where(a => !a.IsDeleted),
                current.SortOrder,
                current.NameAr,
                current.Id,
                moveUp)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public void Add(Achievement achievement) => db.Achievements.Add(achievement);
}
