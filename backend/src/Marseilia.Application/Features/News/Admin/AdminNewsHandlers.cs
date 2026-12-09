using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.News.Admin;

/// <summary>
/// A story as the office manages it. Same facts as the public list plus the ones only the office
/// needs: whether it is live, what the archive is ordered by, and the row version the write echoes.
/// </summary>
public sealed record AdminNewsListItem
{
    public int Id { get; init; }

    public string Slug { get; init; } = string.Empty;

    public string TitleAr { get; init; } = string.Empty;

    public string? TitleEn { get; init; }

    public string? ExcerptAr { get; init; }

    public string? SourceUrl { get; init; }

    public DateTimeOffset PublishedAtUtc { get; init; }

    public bool IsPublished { get; init; }

    public short SortOrder { get; init; }

    public string VerificationStatus { get; init; } = "Unverified";

    public DateTimeOffset UpdatedAtUtc { get; init; }

    public string RowVersion { get; init; } = string.Empty;
}

public sealed record ListAdminNewsQuery;

/// <summary>Publishing or withdrawing one story. The row version is what the reader last saw.</summary>
public sealed record SetNewsPublishedRequest(int Id, bool IsPublished, string? RowVersion);

public sealed class ListAdminNewsHandler(INewsRepository news)
    : IUseCaseHandler<ListAdminNewsQuery, IReadOnlyList<AdminNewsListItem>>
{
    public async Task<Result<IReadOnlyList<AdminNewsListItem>>> HandleAsync(
        ListAdminNewsQuery request,
        CancellationToken cancellationToken)
    {
        var rows = await news.GetForAdminAsync(cancellationToken);
        IReadOnlyList<AdminNewsListItem> response = rows.Select(Map).ToList();
        return Result<IReadOnlyList<AdminNewsListItem>>.Success(response);
    }

    internal static AdminNewsListItem Map(AdminNewsRow row) =>
        new()
        {
            Id = row.Id,
            Slug = row.Slug,
            TitleAr = row.TitleAr,
            TitleEn = row.TitleEn,
            ExcerptAr = row.ExcerptAr,
            SourceUrl = row.SourceUrl,
            PublishedAtUtc = row.PublishedAtUtc,
            IsPublished = row.IsPublished,
            SortOrder = row.SortOrder,
            VerificationStatus = row.VerificationStatus,
            UpdatedAtUtc = row.UpdatedAtUtc,
            RowVersion = row.RowVersion,
        };
}

/// <summary>
/// Publishing is the domain's call, not the screen's: a story with no source or no confirmed
/// verification does not go live, and the reason it cannot is the message the office sees.
/// </summary>
public sealed class SetNewsPublishedHandler(
    INewsRepository news,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser)
    : IUseCaseHandler<SetNewsPublishedRequest, AdminNewsListItem>
{
    public async Task<Result<AdminNewsListItem>> HandleAsync(
        SetNewsPublishedRequest request,
        CancellationToken cancellationToken)
    {
        var article = await news.GetForUpdateAsync(request.Id, cancellationToken);
        if (article is null)
        {
            return Result<AdminNewsListItem>.Failure(Error.NotFound("الخبر غير موجود"));
        }

        if (!string.IsNullOrWhiteSpace(request.RowVersion) &&
            Convert.ToBase64String(article.RowVersion) != request.RowVersion)
        {
            return Result<AdminNewsListItem>.Failure(
                Error.Conflict("concurrency", "الخبر اتعدّل من حد تاني. حدّث الصفحة وجرّب تاني."));
        }

        if (request.IsPublished)
        {
            var published = article.Publish();
            if (published.IsFailure)
            {
                return Result<AdminNewsListItem>.Failure(published.Error);
            }
        }
        else
        {
            article.Unpublish();
        }

        article.UpdatedAtUtc = clock.UtcNow;
        article.UpdatedByUserId = currentUser.UserId;

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var row = await news.GetForAdminAsync(request.Id, cancellationToken);
        return row is null
            ? Result<AdminNewsListItem>.Failure(Error.NotFound("الخبر غير موجود"))
            : Result<AdminNewsListItem>.Success(ListAdminNewsHandler.Map(row));
    }
}
