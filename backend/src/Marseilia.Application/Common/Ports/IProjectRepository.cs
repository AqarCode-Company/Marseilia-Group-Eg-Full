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
    string? LocationNameAr,
    string? LocationNameEn,
    string? DeveloperNameAr,
    string? DeveloperNameEn,
    DateOnly? DeliveryDate,
    ProjectStatus Status,
    string VerificationStatus);

/// <summary>The projects the office publishes, and only those.</summary>
public interface IProjectRepository
{
    Task<IReadOnlyList<ProjectListRow>> GetPublishedAsync(CancellationToken cancellationToken);

    Task<ProjectListRow?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken);
}
