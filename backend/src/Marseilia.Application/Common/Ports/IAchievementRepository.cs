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
    int SortOrder);

/// <summary>The published achievements, in the order the office put them in.</summary>
public interface IAchievementRepository
{
    Task<IReadOnlyList<AchievementRow>> GetPublishedAsync(CancellationToken cancellationToken);
}
