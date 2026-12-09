namespace Marseilia.Application.Features.Achievements;

/// <summary>
/// One published item. No image field: the office has not been given the group's marks, so the
/// page has nothing to render and the client has nothing to guess at. When the decision lands, the
/// image comes back here together with the rights note that made it publishable.
/// </summary>
public sealed record AchievementResponse(
    string Slug,
    string NameAr,
    string? NameEn,
    string Kind,
    string? LocationLineAr,
    string? DescriptionAr,
    string? SourceUrl,
    string? ProjectSlug);

public sealed record ListAchievementsQuery;
