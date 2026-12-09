using Marseilia.Domain.Achievements;

namespace Marseilia.Application.Common.Ports;

public sealed record AchievementRow(
    string Slug,
    string NameAr,
    string? NameEn,
    AchievementKind Kind,
    string? LocationLineAr,
    string? DescriptionAr,
    string? SourceUrl,
    int SortOrder,
    string? ProjectSlug);

/// <summary>
/// One achievement as the office manages it, drafts and unpublished items included, with the
/// image rights note beside the image: an image without a recorded right is not publishable.
/// </summary>
public sealed record AchievementAdminRow(
    int Id,
    string Slug,
    string NameAr,
    string? NameEn,
    AchievementKind Kind,
    string? LocationLineAr,
    string? DescriptionAr,
    string? SourceUrl,
    string? ImageUrl,
    string? ImageRightsNote,
    short SortOrder,
    bool IsPublished,
    string VerificationStatus,
    DateTimeOffset? LastVerifiedAtUtc,
    DateTimeOffset UpdatedAtUtc,
    string RowVersion,
    int? ProjectId,
    string? ProjectNameAr);

/// <summary>The published achievements, in the order the office put them in.</summary>
public interface IAchievementRepository
{
    Task<IReadOnlyList<AchievementRow>> GetPublishedAsync(CancellationToken cancellationToken);

    /// <summary>Every achievement, for the dashboard list.</summary>
    Task<IReadOnlyList<AchievementAdminRow>> GetForAdminAsync(CancellationToken cancellationToken);

    Task<AchievementAdminRow?> GetForAdminAsync(int id, CancellationToken cancellationToken);

    /// <summary>The tracked entity a write changes.</summary>
    Task<Achievement?> GetForUpdateAsync(int id, CancellationToken cancellationToken);

    /// <summary>Whether another achievement already holds this address.</summary>
    Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken);

    /// <summary>The row that currently sits immediately before or after this one in the office's order.</summary>
    Task<Achievement?> GetNeighbourAsync(int id, bool moveUp, CancellationToken cancellationToken);

    void Add(Achievement achievement);
}
