using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Reference;

namespace Marseilia.Application.Features.Projects.Admin;

/// <summary>
/// A project as the dashboard sees it: the row itself plus the two names it points at, so the
/// editor shows "الإسكندرية" rather than a foreign key nobody can check.
/// </summary>
public sealed record ProjectAdminResponse(
    int Id,
    string Slug,
    string NameAr,
    string? NameEn,
    string? DescriptionAr,
    string? DescriptionEn,
    int? LocationId,
    string? LocationNameAr,
    string? LocationNameEn,
    int? DeveloperId,
    string? DeveloperNameAr,
    string? DeveloperNameEn,
    DateOnly? DeliveryDate,
    string Status,
    string VerificationStatus,
    bool IsPublished)
{
    public static ProjectAdminResponse From(
        Project project,
        IReadOnlyList<NamedOption> locations,
        IReadOnlyList<NamedOption> developers)
    {
        var location = project.LocationId is { } locationId
            ? locations.FirstOrDefault(l => l.Id == locationId)
            : null;
        var developer = project.DeveloperId is { } developerId
            ? developers.FirstOrDefault(d => d.Id == developerId)
            : null;

        return new ProjectAdminResponse(
            project.Id,
            project.Slug,
            project.NameAr,
            project.NameEn,
            project.DescriptionAr,
            project.DescriptionEn,
            project.LocationId,
            location?.NameAr,
            location?.NameEn,
            project.DeveloperId,
            developer?.NameAr,
            developer?.NameEn,
            project.DeliveryDate,
            ProjectStatusCodes.ToCode(project.Status),
            project.VerificationStatus.ToCode(),
            project.IsPublished);
    }
}

/// <summary>The pickers the project editor needs, in one round trip.</summary>
public sealed record ProjectOptionsResponse(
    IReadOnlyList<NamedOption> Locations,
    IReadOnlyList<NamedOption> Developers);

public sealed record ListProjectsAdminQuery;

public sealed record GetProjectAdminQuery(int Id);

public sealed record GetProjectOptionsQuery;

/// <summary>
/// A new project. The slug is the public address and cannot change afterwards. There is no image
/// field: what may be shown of the group's projects is not settled, so the catalogue carries none.
/// </summary>
public sealed record CreateProjectRequest(
    string Slug,
    string NameAr,
    string? NameEn,
    string? DescriptionAr,
    string? DescriptionEn,
    int? LocationId,
    int? DeveloperId,
    DateOnly? DeliveryDate,
    string? Status,
    string? VerificationStatus);

public sealed record UpdateProjectRequest(
    int Id,
    string NameAr,
    string? NameEn,
    string? DescriptionAr,
    string? DescriptionEn,
    int? LocationId,
    int? DeveloperId,
    DateOnly? DeliveryDate,
    string? Status,
    string? VerificationStatus);

/// <summary>Publishing and withdrawing. Publishing runs the entity's own guard.</summary>
public sealed record SetProjectPublishedRequest(int Id, bool Published);
