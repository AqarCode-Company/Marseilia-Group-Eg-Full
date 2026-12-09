using System.Text.RegularExpressions;
using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.News.Admin;

/// <summary>
/// A story as the office writes it. The slug is the story's public address and is never derived
/// from the Arabic title: an address nobody can read is worse than one the office typed. Publishing
/// is not part of this request, because going live has its own rules.
/// </summary>
public sealed record SaveNewsRequest
{
    public string? Slug { get; init; }

    public string TitleAr { get; init; } = string.Empty;

    public string? TitleEn { get; init; }

    public string? ExcerptAr { get; init; }

    public string? BodyAr { get; init; }

    public string? HeroImageUrl { get; init; }

    public string? SourceUrl { get; init; }

    public DateTimeOffset? PublishedAtUtc { get; init; }

    public short SortOrder { get; init; }

    public string VerificationStatus { get; init; } = "Unverified";

    public string? RowVersion { get; init; }
}

public sealed class CreateNewsHandler(
    INewsRepository news,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser)
    : IUseCaseHandler<SaveNewsRequest, AdminNewsListItem>
{
    public async Task<Result<AdminNewsListItem>> HandleAsync(
        SaveNewsRequest request,
        CancellationToken cancellationToken)
    {
        var checkedRequest = SaveNews.Normalise(request);
        if (checkedRequest.IsFailure)
        {
            return Result<AdminNewsListItem>.Failure(checkedRequest.Error);
        }

        var (slug, title, sourceUrl) = checkedRequest.Value;

        if (await news.SlugExistsAsync(slug, null, cancellationToken))
        {
            return Result<AdminNewsListItem>.Failure(
                Error.Duplicate($"الرابط {slug} مستخدم في خبر تاني"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<AdminNewsListItem>.Failure(codeRefusal);
        }

        var now = clock.UtcNow;
        var article = new Domain.News.NewsArticle
        {
            Slug = slug,
            TitleAr = title,
            TitleEn = SaveNews.Blank(request.TitleEn),
            ExcerptAr = SaveNews.Blank(request.ExcerptAr),
            BodyAr = SaveNews.Blank(request.BodyAr),
            HeroImageUrl = SaveNews.Blank(request.HeroImageUrl),
            SourceUrl = sourceUrl,
            PublishedAtUtc = request.PublishedAtUtc ?? now,
            IsPublished = false,
            SortOrder = request.SortOrder,
            VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus),
            CreatedAtUtc = now,
            CreatedByUserId = currentUser.UserId,
            UpdatedAtUtc = now,
            UpdatedByUserId = currentUser.UserId,
        };

        news.Add(article);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var row = await news.GetForAdminAsync(article.Id, cancellationToken);
        return row is null
            ? Result<AdminNewsListItem>.Failure(Error.NotFound("الخبر غير موجود"))
            : Result<AdminNewsListItem>.Success(ListAdminNewsHandler.Map(row));
    }
}

public sealed class UpdateNewsHandler(
    INewsRepository news,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser)
    : IUseCaseHandler<(int Id, SaveNewsRequest Request), AdminNewsListItem>
{
    public async Task<Result<AdminNewsListItem>> HandleAsync(
        (int Id, SaveNewsRequest Request) command,
        CancellationToken cancellationToken)
    {
        var (id, request) = command;

        var article = await news.GetForUpdateAsync(id, cancellationToken);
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

        var checkedRequest = SaveNews.Normalise(request);
        if (checkedRequest.IsFailure)
        {
            return Result<AdminNewsListItem>.Failure(checkedRequest.Error);
        }

        var (slug, title, sourceUrl) = checkedRequest.Value;

        if (await news.SlugExistsAsync(slug, id, cancellationToken))
        {
            return Result<AdminNewsListItem>.Failure(
                Error.Duplicate($"الرابط {slug} مستخدم في خبر تاني"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<AdminNewsListItem>.Failure(codeRefusal);
        }

        article.Slug = slug;
        article.TitleAr = title;
        article.TitleEn = SaveNews.Blank(request.TitleEn);
        article.ExcerptAr = SaveNews.Blank(request.ExcerptAr);
        article.BodyAr = SaveNews.Blank(request.BodyAr);
        article.HeroImageUrl = SaveNews.Blank(request.HeroImageUrl);
        article.SourceUrl = sourceUrl;
        if (request.PublishedAtUtc is { } publishedAt)
        {
            article.PublishedAtUtc = publishedAt;
        }

        article.SortOrder = request.SortOrder;
        article.VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus);
        article.UpdatedAtUtc = clock.UtcNow;
        article.UpdatedByUserId = currentUser.UserId;

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var row = await news.GetForAdminAsync(id, cancellationToken);
        return row is null
            ? Result<AdminNewsListItem>.Failure(Error.NotFound("الخبر غير موجود"))
            : Result<AdminNewsListItem>.Success(ListAdminNewsHandler.Map(row));
    }
}

/// <summary>The whole story, body included, for the editor to load before anyone changes it.</summary>
public sealed record AdminNewsDetailResponse
{
    public int Id { get; init; }

    public string Slug { get; init; } = string.Empty;

    public string TitleAr { get; init; } = string.Empty;

    public string? TitleEn { get; init; }

    public string? ExcerptAr { get; init; }

    public string? BodyAr { get; init; }

    public string? HeroImageUrl { get; init; }

    public string? SourceUrl { get; init; }

    public DateTimeOffset? PublishedAtUtc { get; init; }

    public bool IsPublished { get; init; }

    public short SortOrder { get; init; }

    public string VerificationStatus { get; init; } = "Unverified";

    public string RowVersion { get; init; } = string.Empty;

    /// <summary>Who wrote the story and who last touched it: the trail the archive already keeps.</summary>
    public DateTimeOffset CreatedAtUtc { get; init; }

    public string? CreatedByName { get; init; }

    public DateTimeOffset UpdatedAtUtc { get; init; }

    public string? UpdatedByName { get; init; }
}

public sealed class GetAdminNewsDetailHandler(INewsRepository news, IAdminReadModel readModel)
    : IUseCaseHandler<int, AdminNewsDetailResponse>
{
    public async Task<Result<AdminNewsDetailResponse>> HandleAsync(
        int id,
        CancellationToken cancellationToken)
    {
        var article = await news.GetDetailAsync(id, cancellationToken);
        if (article is null)
        {
            return Result<AdminNewsDetailResponse>.Failure(Error.NotFound("الخبر غير موجود"));
        }

        var userIds = new[] { article.CreatedByUserId, article.UpdatedByUserId }
            .Where(id => id is > 0)
            .Select(id => id!.Value)
            .Distinct()
            .ToList();
        var names = userIds.Count == 0
            ? new Dictionary<int, string>()
            : await readModel.GetUserNamesAsync(userIds, cancellationToken);

        string? NameOf(int? userId) =>
            userId is { } id && names.TryGetValue(id, out var name) ? name : null;

        return Result<AdminNewsDetailResponse>.Success(new AdminNewsDetailResponse
        {
            Id = article.Id,
            Slug = article.Slug,
            TitleAr = article.TitleAr,
            TitleEn = article.TitleEn,
            ExcerptAr = article.ExcerptAr,
            BodyAr = article.BodyAr,
            HeroImageUrl = article.HeroImageUrl,
            SourceUrl = article.SourceUrl,
            PublishedAtUtc = article.PublishedAtUtc,
            IsPublished = article.IsPublished,
            SortOrder = article.SortOrder,
            VerificationStatus = article.VerificationStatus.ToCode(),
            RowVersion = Convert.ToBase64String(article.RowVersion),
            CreatedAtUtc = article.CreatedAtUtc,
            CreatedByName = NameOf(article.CreatedByUserId),
            UpdatedAtUtc = article.UpdatedAtUtc,
            UpdatedByName = NameOf(article.UpdatedByUserId),
        });
    }
}

internal static class SaveNews
{
    private static readonly Regex SlugShape = new("^[a-z0-9]+(-[a-z0-9]+)*$", RegexOptions.Compiled);

    internal static string? Blank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    /// <summary>
    /// The three things every story needs before it is worth storing: an address, a title, and the
    /// page it came from. The source is required here rather than at publish time, so a story can
    /// never sit in the archive without the trail that makes it theirs.
    /// </summary>
    internal static Result<(string Slug, string Title, string SourceUrl)> Normalise(SaveNewsRequest request)
    {
        var title = (request.TitleAr ?? string.Empty).Trim();
        if (title.Length < 8)
        {
            return Result<(string, string, string)>.Failure(
                Error.Validation("titleAr", "العنوان مطلوب، ٨ حروف على الأقل"));
        }

        var slug = (request.Slug ?? string.Empty).Trim().ToLowerInvariant();
        if (slug.Length == 0)
        {
            return Result<(string, string, string)>.Failure(
                Error.Validation("slug", "اكتب عنوان الرابط بالإنجليزي، زي marseilia-news"));
        }

        if (!SlugShape.IsMatch(slug) || slug.Length > 180)
        {
            return Result<(string, string, string)>.Failure(
                Error.Validation("slug", "الرابط بحروف إنجليزي صغيرة وأرقام وشرطات بس"));
        }

        var sourceUrl = (request.SourceUrl ?? string.Empty).Trim();
        if (sourceUrl.Length == 0)
        {
            return Result<(string, string, string)>.Failure(
                Error.Validation("sourceUrl", "اكتب صفحة الخبر على موقع المجموعة، من غيرها الخبر ملوش مصدر"));
        }

        return Result<(string, string, string)>.Success((slug, title, sourceUrl));
    }
}
