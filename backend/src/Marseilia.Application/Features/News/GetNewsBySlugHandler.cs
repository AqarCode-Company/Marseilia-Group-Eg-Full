using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.News;

/// <summary>
/// One published story. A draft, unpublished or deleted story is a not-found with no distinction
/// from a slug that never existed.
/// </summary>
public sealed class GetNewsBySlugHandler(INewsRepository news)
    : IUseCaseHandler<GetNewsBySlugQuery, NewsDetailResponse>
{
    public async Task<Result<NewsDetailResponse>> HandleAsync(
        GetNewsBySlugQuery request, CancellationToken cancellationToken)
    {
        var slug = request.Slug?.Trim();
        if (string.IsNullOrWhiteSpace(slug))
        {
            return Result<NewsDetailResponse>.Failure(Error.NotFound("خبر"));
        }

        var row = await news.GetPublishedBySlugAsync(slug, cancellationToken);
        if (row is null)
        {
            return Result<NewsDetailResponse>.Failure(Error.NotFound("خبر"));
        }

        return Result<NewsDetailResponse>.Success(new NewsDetailResponse(
            row.Slug, row.TitleAr, row.TitleEn, row.ExcerptAr, row.BodyAr,
            row.HeroImageUrl, row.SourceUrl, row.PublishedAtUtc));
    }
}
