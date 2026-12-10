using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Reference;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

/// <summary>
/// Reads the catalogue. Names of the location and the developer are subqueries rather than joins so
/// a project with neither still comes back, which is the state most of them are in.
///
/// Ordering happens on the source columns, before the projection. Ordering by a member of a
/// projected row that contains those subqueries is not something EF can translate, and it fails at
/// run time, not at build time: the catalogue answered 500 on every call until this moved.
/// </summary>
public sealed class ProjectRepository(MarseiliaDbContext db) : IProjectRepository
{
    public async Task<IReadOnlyList<ProjectListRow>> GetPublishedAsync(CancellationToken cancellationToken) =>
        await Project(Published().OrderBy(p => p.NameAr).ThenBy(p => p.Id)).ToListAsync(cancellationToken);

    public Task<ProjectListRow?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken) =>
        // The slug is matched on the entity, before the projection. Filtering on a row that holds
        // the location and developer subqueries is the same untranslatable shape the ordering above
        // used to have, and it took the project page down with a 500 on every slug.
        Project(Published().Where(p => p.Slug == slug)).FirstOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<Project>> ListAllAsync(CancellationToken cancellationToken) =>
        await db.Projects.AsNoTracking()
            .Where(p => !p.IsDeleted)
            .OrderBy(p => p.NameAr)
            .ThenBy(p => p.Id)
            .ToListAsync(cancellationToken);

    public Task<Project?> FindAsync(int id, CancellationToken cancellationToken) =>
        db.Projects.FirstOrDefaultAsync(p => p.Id == id && !p.IsDeleted, cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken) =>
        db.Projects.AnyAsync(
            p => p.Slug == slug && (exceptId == null || p.Id != exceptId), cancellationToken);

    public void Add(Project project) => db.Projects.Add(project);

    public async Task<IReadOnlyList<NamedOption>> ListLocationOptionsAsync(CancellationToken cancellationToken) =>
        await db.Locations.AsNoTracking()
            .Where(l => l.IsActive)
            .OrderBy(l => l.NameAr)
            .Select(l => new NamedOption(l.Id, l.NameAr, l.NameEn))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<NamedOption>> ListDeveloperOptionsAsync(CancellationToken cancellationToken) =>
        await db.Developers.AsNoTracking()
            .OrderBy(d => d.NameAr)
            .Select(d => new NamedOption(d.Id, d.NameAr, d.NameEn))
            .ToListAsync(cancellationToken);

    private IQueryable<Project> Published() =>
        db.Projects.AsNoTracking().Where(p => p.IsPublished && !p.IsDeleted);

    private IQueryable<ProjectListRow> Project(IQueryable<Project> projects) =>
        projects.Select(p => new ProjectListRow(
                p.Id,
                p.Slug,
                p.NameAr,
                p.NameEn,
                p.DescriptionAr,
                p.DescriptionEn,
                db.Locations.Where(l => l.Id == p.LocationId).Select(l => l.NameAr).FirstOrDefault(),
                db.Locations.Where(l => l.Id == p.LocationId).Select(l => l.NameEn).FirstOrDefault(),
                db.Developers.Where(d => d.Id == p.DeveloperId).Select(d => d.NameAr).FirstOrDefault(),
                db.Developers.Where(d => d.Id == p.DeveloperId).Select(d => d.NameEn).FirstOrDefault(),
                p.DeliveryDate,
                p.Status,
                p.VerificationStatus.ToString()));
}
