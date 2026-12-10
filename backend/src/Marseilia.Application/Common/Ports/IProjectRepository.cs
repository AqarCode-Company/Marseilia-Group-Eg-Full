using Marseilia.Domain.Reference;

namespace Marseilia.Application.Common.Ports;

/// <summary>
/// One project as the public pages need it: its own fields plus the two names it points at, read
/// in the same round trip so the catalogue is one query rather than one per card.
/// </summary>
public sealed record ProjectListRow(
    int Id,
    string Slug,
    string NameAr,
    string? NameEn,
    string? DescriptionAr,
    string? DescriptionEn,
    string? LocationNameAr,
    string? LocationNameEn,
    string? DeveloperNameAr,
    string? DeveloperNameEn,
    DateOnly? DeliveryDate,
    ProjectStatus Status,
    string VerificationStatus);

/// <summary>
/// A location or a developer as a picker needs it: the id to store and both names to show.
/// </summary>
public sealed record NamedOption(int Id, string NameAr, string? NameEn);

/// <summary>The projects the office publishes, and only those.</summary>
public interface IProjectRepository
{
    Task<IReadOnlyList<ProjectListRow>> GetPublishedAsync(CancellationToken cancellationToken);

    Task<ProjectListRow?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken);

    /// <summary>Every project, published or not, for the dashboard.</summary>
    Task<IReadOnlyList<Project>> ListAllAsync(CancellationToken cancellationToken);

    Task<Project?> FindAsync(int id, CancellationToken cancellationToken);

    Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken);

    void Add(Project project);

    /// <summary>Every location the dashboard can attach a project to, parent areas included.</summary>
    Task<IReadOnlyList<NamedOption>> ListLocationOptionsAsync(CancellationToken cancellationToken);

    /// <summary>Every developer, so a project's developer can be picked rather than typed as an id.</summary>
    Task<IReadOnlyList<NamedOption>> ListDeveloperOptionsAsync(CancellationToken cancellationToken);
}
