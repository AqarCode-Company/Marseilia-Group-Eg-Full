using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Content;
using Marseilia.Domain.Identity;

namespace Marseilia.Application.Features.Content;

/// <summary>
/// Content blocks are edited under the same permission as settings: both are owner-facing
/// copy that changes without a deploy.
/// </summary>
public sealed class ListContentBlocksHandler(IContentBlockRepository blocks, ICurrentUser currentUser)
    : IUseCaseHandler<ListContentBlocksQuery, IReadOnlyList<ContentBlockResponse>>
{
    public async Task<Result<IReadOnlyList<ContentBlockResponse>>> HandleAsync(
        ListContentBlocksQuery request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<IReadOnlyList<ContentBlockResponse>>.Failure(Error.Forbidden());
        }

        var rows = await blocks.ListAsync(request.Key, cancellationToken);
        IReadOnlyList<ContentBlockResponse> response = rows.Select(ContentBlockResponse.From).ToList();
        return Result<IReadOnlyList<ContentBlockResponse>>.Success(response);
    }
}

public sealed class GetContentBlockHandler(IContentBlockRepository blocks, ICurrentUser currentUser)
    : IUseCaseHandler<GetContentBlockQuery, ContentBlockResponse>
{
    public async Task<Result<ContentBlockResponse>> HandleAsync(
        GetContentBlockQuery request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<ContentBlockResponse>.Failure(Error.Forbidden());
        }

        var row = await blocks.GetAsync(request.Id, cancellationToken);
        return row is null
            ? Result<ContentBlockResponse>.Failure(Error.NotFound())
            : Result<ContentBlockResponse>.Success(ContentBlockResponse.From(row));
    }
}

public sealed class CreateContentBlockHandler(
    IContentBlockRepository blocks,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<CreateContentBlockRequest, ContentBlockResponse>
{
    public async Task<Result<ContentBlockResponse>> HandleAsync(
        CreateContentBlockRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<ContentBlockResponse>.Failure(Error.Forbidden());
        }

        var key = request.Key.Trim();
        var locale = Locales.Normalize(request.Locale);

        if (await blocks.FindAsync(key, locale, cancellationToken) is not null)
        {
            return Result<ContentBlockResponse>.Failure(
                Error.Duplicate($"الفقرة {key} موجودة بالفعل بنفس اللغة"));
        }

        // Arabic is the source: an English row without an Arabic one would have nothing to fall back to.
        if (locale != Locales.Arabic && await blocks.FindAsync(key, Locales.Arabic, cancellationToken) is null)
        {
            return Result<ContentBlockResponse>.Failure(
                Error.Validation("key", "اكتب الفقرة بالعربي الأول قبل النسخة الإنجليزي"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<ContentBlockResponse>.Failure(codeRefusal);
        }

        var block = new ContentBlock
        {
            BlockKey = key,
            Locale = locale,
            Title = Blank(request.Title),
            BodyHtml = Blank(request.BodyHtml),
            IsPublished = request.IsPublished,
            VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus),
            UpdatedAtUtc = clock.UtcNow,
            UpdatedByUserId = currentUser.UserId,
        };

        await blocks.AddAsync(block, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<ContentBlockResponse>.Success(ContentBlockResponse.From(block));
    }

    private static string? Blank(string? v) => string.IsNullOrWhiteSpace(v) ? null : v;
}

public sealed class UpdateContentBlockHandler(
    IContentBlockRepository blocks,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<UpdateContentBlockRequest, ContentBlockResponse>
{
    public async Task<Result<ContentBlockResponse>> HandleAsync(
        UpdateContentBlockRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<ContentBlockResponse>.Failure(Error.Forbidden());
        }

        var row = await blocks.GetAsync(request.Id, cancellationToken);
        if (row is null)
        {
            return Result<ContentBlockResponse>.Failure(Error.NotFound());
        }

        if (request.Key is not null && !string.Equals(request.Key, row.BlockKey, StringComparison.Ordinal))
        {
            return Result<ContentBlockResponse>.Failure(
                Error.Validation("key", "مفتاح الفقرة مينفعش يتغير بعد ما اتعمل"));
        }

        if (request.Locale is not null && !string.Equals(request.Locale, row.Locale, StringComparison.OrdinalIgnoreCase))
        {
            return Result<ContentBlockResponse>.Failure(
                Error.Validation("locale", "لغة الفقرة مينفعش تتغير بعد ما اتعملت"));
        }

        if (row.Locale == Locales.Arabic && string.IsNullOrWhiteSpace(request.BodyHtml))
        {
            return Result<ContentBlockResponse>.Failure(
                Error.Validation("bodyHtml", "اكتب نص الفقرة بالعربي"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<ContentBlockResponse>.Failure(codeRefusal);
        }

        row.Title = string.IsNullOrWhiteSpace(request.Title) ? null : request.Title;
        row.BodyHtml = string.IsNullOrWhiteSpace(request.BodyHtml) ? null : request.BodyHtml;
        row.IsPublished = request.IsPublished;
        if (request.VerificationStatus is not null)
        {
            row.VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus);
        }

        row.UpdatedAtUtc = clock.UtcNow;
        row.UpdatedByUserId = currentUser.UserId;

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<ContentBlockResponse>.Success(ContentBlockResponse.From(row));
    }
}

public sealed class DeleteContentBlockHandler(
    IContentBlockRepository blocks,
    IUnitOfWork unitOfWork,
    ICurrentUser currentUser) : IUseCaseHandler<DeleteContentBlockRequest, bool>
{
    public async Task<Result<bool>> HandleAsync(DeleteContentBlockRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<bool>.Failure(Error.Forbidden());
        }

        var row = await blocks.GetAsync(request.Id, cancellationToken);
        if (row is null)
        {
            return Result<bool>.Failure(Error.NotFound());
        }

        if (row.Locale == Locales.Arabic && await blocks.HasOtherLocalesAsync(row.BlockKey, row.Locale, cancellationToken))
        {
            return Result<bool>.Failure(Error.Conflict(
                "invalid_transition", "امسح النسخة الإنجليزي الأول، الفقرة العربي هي الأصل"));
        }

        blocks.Remove(row);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }
}
