namespace Marseilia.Application.Features.Projects;

/// <summary>
/// A published project as a card. Both languages come back in one payload: a compound name and the
/// district it sits in are not always translatable one to one, and the client knows which language
/// the page is in. No media: the office has not settled what may be shown of the group's projects.
/// </summary>
public sealed record ProjectSummaryResponse(
    string Slug,
    string NameAr,
    string? NameEn,
    string? ExcerptAr,
    string? ExcerptEn,
    string? LocationNameAr,
    string? LocationNameEn,
    string? DeveloperNameAr,
    string? DeveloperNameEn,
    DateOnly? DeliveryDate,
    string Status);

/// <summary>A published project with everything the detail page shows.</summary>
public sealed record ProjectDetailResponse(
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
    string Status);

public sealed record ListProjectsQuery;

public sealed record GetProjectBySlugQuery(string Slug);
