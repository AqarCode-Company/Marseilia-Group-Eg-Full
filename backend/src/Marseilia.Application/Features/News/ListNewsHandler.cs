using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.News;

/// <summary>
/// The public archive. Only published stories, newest original publication date first, so an old
/// story cannot drift to the top of the list because its row was touched.
/// </summary>
public sealed class ListNewsHandler(INewsRepository news)
    : IUseCaseHandler<ListNewsQuery, IReadOnlyList<NewsSummaryResponse>>
{
    private const int MaxTake = 100;

    public async Task<Result<IReadOnlyList<NewsSummaryResponse>>> HandleAsync(
        ListNewsQuery request, CancellationToken cancellationToken)
    {
        var take = request.Take <= 0 ? 50 : Math.Min(request.Take, MaxTake);
        var rows = await news.GetPublishedAsync(take, cancellationToken);
        IReadOnlyList<NewsSummaryResponse> response = rows
            .Select(n => new NewsSummaryResponse(
                n.Slug, n.TitleAr, n.TitleEn, n.ExcerptAr, n.HeroImageUrl, n.PublishedAtUtc))
            .ToList();
        return Result<IReadOnlyList<NewsSummaryResponse>>.Success(response);
    }
}
