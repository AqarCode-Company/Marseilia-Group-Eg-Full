using Marseilia.Application.Common.Ports;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

/// <summary>
/// Reads the catalogue. Names of the location and the developer are subqueries rather than joins so
/// a project with neither still comes back, which is the state most of them are in.
/// </summary>
public sealed class ProjectRepository(MarseiliaDbContext db) : IProjectRepository
{
    public async Task<IReadOnlyList<ProjectListRow>> GetPublishedAsync(CancellationToken cancellationToken) =>
        await Query().OrderBy(p => p.NameAr).ThenBy(p => p.Id).ToListAsync(cancellationToken);

    public Task<ProjectListRow?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken) =>
        Query().FirstOrDefaultAsync(p => p.Slug == slug, cancellationToken);

    private IQueryable<ProjectListRow> Query() =>
        db.Projects.AsNoTracking()
            .Where(p => p.IsPublished && !p.IsDeleted)
            .Select(p => new ProjectListRow(
                p.Id,
                p.Slug,
                p.NameAr,
                p.NameEn,
                p.DescriptionAr,
                db.Locations.Where(l => l.Id == p.LocationId).Select(l => l.NameAr).FirstOrDefault(),
                db.Locations.Where(l => l.Id == p.LocationId).Select(l => l.NameEn).FirstOrDefault(),
                db.Developers.Where(d => d.Id == p.DeveloperId).Select(d => d.NameAr).FirstOrDefault(),
                db.Developers.Where(d => d.Id == p.DeveloperId).Select(d => d.NameEn).FirstOrDefault(),
                p.DeliveryDate,
                p.Status,
                p.VerificationStatus.ToString()));
}
