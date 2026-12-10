using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Projects;

/// <summary>
/// The public catalogue. No permission check: these are projects the office has published, and
/// publication already required a verification status.
/// </summary>
public sealed class ListProjectsHandler(IProjectRepository projects)
    : IUseCaseHandler<ListProjectsQuery, IReadOnlyList<ProjectSummaryResponse>>
{
    public async Task<Result<IReadOnlyList<ProjectSummaryResponse>>> HandleAsync(
        ListProjectsQuery request, CancellationToken cancellationToken)
    {
        var rows = await projects.GetPublishedAsync(cancellationToken);
        IReadOnlyList<ProjectSummaryResponse> response = rows
            .Select(p => new ProjectSummaryResponse(
                p.Slug,
                p.NameAr,
                p.NameEn,
                ProjectExcerpt.FirstSentence(p.DescriptionAr),
                ProjectExcerpt.FirstSentence(p.DescriptionEn),
                p.LocationNameAr,
                p.LocationNameEn,
                p.DeveloperNameAr,
                p.DeveloperNameEn,
                p.DeliveryDate,
                p.Status.ToCode()))
            .ToList();
        return Result<IReadOnlyList<ProjectSummaryResponse>>.Success(response);
    }
}
