using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Achievements;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Achievements;

/// <summary>
/// The public achievements list. Ordered by the office's own sort order, then by name, so the
/// order is a decision someone made rather than the order rows happened to be inserted.
/// </summary>
public sealed class ListAchievementsHandler(IAchievementRepository achievements)
    : IUseCaseHandler<ListAchievementsQuery, IReadOnlyList<AchievementResponse>>
{
    public async Task<Result<IReadOnlyList<AchievementResponse>>> HandleAsync(
        ListAchievementsQuery request, CancellationToken cancellationToken)
    {
        var rows = await achievements.GetPublishedAsync(cancellationToken);
        IReadOnlyList<AchievementResponse> response = rows
            .Select(a => new AchievementResponse(
                a.Slug,
                a.NameAr,
                a.NameEn,
                KindCode(a.Kind),
                a.LocationLineAr,
                a.DescriptionAr,
                a.SourceUrl,
                a.ProjectSlug))
            .ToList();
        return Result<IReadOnlyList<AchievementResponse>>.Success(response);
    }

    private static string KindCode(AchievementKind kind) => kind switch
    {
        AchievementKind.Mall => "mall",
        AchievementKind.Brand => "brand",
        AchievementKind.Other => "other",
        _ => "project",
    };
}
