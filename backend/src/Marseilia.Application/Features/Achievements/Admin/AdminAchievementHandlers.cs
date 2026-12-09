using System.Text.RegularExpressions;
using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Achievements;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;

namespace Marseilia.Application.Features.Achievements.Admin;

/// <summary>One achievement as the office manages it.</summary>
public sealed record AchievementAdminResponse
{
    public int Id { get; init; }

    public string Slug { get; init; } = string.Empty;

    public string NameAr { get; init; } = string.Empty;

    public string? NameEn { get; init; }

    public string Kind { get; init; } = "project";

    public string? LocationLineAr { get; init; }

    public string? DescriptionAr { get; init; }

    public string? SourceUrl { get; init; }

    public string? ImageUrl { get; init; }

    public string? ImageRightsNote { get; init; }

    public short SortOrder { get; init; }

    public bool IsPublished { get; init; }

    public string VerificationStatus { get; init; } = "Unverified";

    public DateTimeOffset? LastVerifiedAtUtc { get; init; }

    public DateTimeOffset UpdatedAtUtc { get; init; }

    public string RowVersion { get; init; } = string.Empty;

    /// <summary>The project page this item is, when the office linked one.</summary>
    public int? ProjectId { get; init; }

    public string? ProjectNameAr { get; init; }

    internal static AchievementAdminResponse From(AchievementAdminRow row) => new()
    {
        Id = row.Id,
        Slug = row.Slug,
        NameAr = row.NameAr,
        NameEn = row.NameEn,
        Kind = AchievementCodes.KindCode(row.Kind),
        LocationLineAr = row.LocationLineAr,
        DescriptionAr = row.DescriptionAr,
        SourceUrl = row.SourceUrl,
        ImageUrl = row.ImageUrl,
        ImageRightsNote = row.ImageRightsNote,
        SortOrder = row.SortOrder,
        IsPublished = row.IsPublished,
        VerificationStatus = row.VerificationStatus,
        LastVerifiedAtUtc = row.LastVerifiedAtUtc,
        UpdatedAtUtc = row.UpdatedAtUtc,
        RowVersion = row.RowVersion,
        ProjectId = row.ProjectId,
        ProjectNameAr = row.ProjectNameAr,
    };
}

public sealed record ListAdminAchievementsQuery;

public sealed class ListAdminAchievementsHandler(
    IAchievementRepository achievements,
    ICurrentUser currentUser)
    : IUseCaseHandler<ListAdminAchievementsQuery, IReadOnlyList<AchievementAdminResponse>>
{
    public async Task<Result<IReadOnlyList<AchievementAdminResponse>>> HandleAsync(
        ListAdminAchievementsQuery request,
        CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<IReadOnlyList<AchievementAdminResponse>>.Failure(Error.Forbidden());
        }

        var rows = await achievements.GetForAdminAsync(cancellationToken);
        IReadOnlyList<AchievementAdminResponse> response =
            rows.Select(AchievementAdminResponse.From).ToList();
        return Result<IReadOnlyList<AchievementAdminResponse>>.Success(response);
    }
}

public sealed class GetAdminAchievementHandler(
    IAchievementRepository achievements,
    ICurrentUser currentUser)
    : IUseCaseHandler<int, AchievementAdminResponse>
{
    public async Task<Result<AchievementAdminResponse>> HandleAsync(
        int id,
        CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<AchievementAdminResponse>.Failure(Error.Forbidden());
        }

        var row = await achievements.GetForAdminAsync(id, cancellationToken);
        return row is null
            ? Result<AchievementAdminResponse>.Failure(Error.NotFound("الإنجاز غير موجود"))
            : Result<AchievementAdminResponse>.Success(AchievementAdminResponse.From(row));
    }
}

/// <summary>
/// What the office types. Nothing here is inferred: a location line, a description and an image
/// are recorded only when the office writes them, and an image is stored beside the note that says
/// where the right to show it came from.
/// </summary>
public sealed record SaveAchievementRequest
{
    public string? Slug { get; init; }

    public string NameAr { get; init; } = string.Empty;

    public string? NameEn { get; init; }

    public string Kind { get; init; } = "project";

    public string? LocationLineAr { get; init; }

    public string? DescriptionAr { get; init; }

    public string? SourceUrl { get; init; }

    public string? ImageUrl { get; init; }

    public string? ImageRightsNote { get; init; }

    public short SortOrder { get; init; }

    public string VerificationStatus { get; init; } = "Unverified";

    /// <summary>
    /// The project this item is, when it is one. Null is the normal case: a mark or a brand is not a
    /// project, and nothing here infers the link from a name.
    /// </summary>
    public int? ProjectId { get; init; }

    public string? RowVersion { get; init; }
}

public sealed class CreateAchievementHandler(
    IAchievementRepository achievements,
    IProjectRepository projects,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser)
    : IUseCaseHandler<SaveAchievementRequest, AchievementAdminResponse>
{
    public async Task<Result<AchievementAdminResponse>> HandleAsync(
        SaveAchievementRequest request,
        CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<AchievementAdminResponse>.Failure(Error.Forbidden());
        }

        var normalised = AchievementCodes.Normalise(request);
        if (normalised.IsFailure)
        {
            return Result<AchievementAdminResponse>.Failure(normalised.Error);
        }

        var value = normalised.Value;
        if (await achievements.SlugExistsAsync(value.Slug, null, cancellationToken))
        {
            return Result<AchievementAdminResponse>.Failure(
                Error.Duplicate($"الرابط {value.Slug} مستخدم في إنجاز تاني"));
        }

        if (request.ProjectId is { } projectId &&
            await projects.FindAsync(projectId, cancellationToken) is null)
        {
            return Result<AchievementAdminResponse>.Failure(
                Error.Validation("projectId", "المشروع المختار مش موجود"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<AchievementAdminResponse>.Failure(codeRefusal);
        }

        var now = clock.UtcNow;
        var achievement = new Achievement
        {
            ProjectId = request.ProjectId,
            Slug = value.Slug,
            NameAr = value.NameAr,
            NameEn = AchievementCodes.Blank(request.NameEn),
            Kind = AchievementCodes.KindFromCode(request.Kind),
            LocationLineAr = AchievementCodes.Blank(request.LocationLineAr),
            DescriptionAr = AchievementCodes.Blank(request.DescriptionAr),
            SourceUrl = value.SourceUrl,
            ImageUrl = value.ImageUrl,
            ImageRightsNote = value.ImageRightsNote,
            SortOrder = request.SortOrder,
            IsPublished = false,
            VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus),
            CreatedAtUtc = now,
            CreatedByUserId = currentUser.UserId,
            UpdatedAtUtc = now,
            UpdatedByUserId = currentUser.UserId,
        };

        achievements.Add(achievement);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var row = await achievements.GetForAdminAsync(achievement.Id, cancellationToken);
        return row is null
            ? Result<AchievementAdminResponse>.Failure(Error.NotFound("الإنجاز غير موجود"))
            : Result<AchievementAdminResponse>.Success(AchievementAdminResponse.From(row));
    }
}

public sealed class UpdateAchievementHandler(
    IAchievementRepository achievements,
    IProjectRepository projects,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser)
    : IUseCaseHandler<(int Id, SaveAchievementRequest Request), AchievementAdminResponse>
{
    public async Task<Result<AchievementAdminResponse>> HandleAsync(
        (int Id, SaveAchievementRequest Request) command,
        CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<AchievementAdminResponse>.Failure(Error.Forbidden());
        }

        var (id, request) = command;
        var achievement = await achievements.GetForUpdateAsync(id, cancellationToken);
        if (achievement is null)
        {
            return Result<AchievementAdminResponse>.Failure(Error.NotFound("الإنجاز غير موجود"));
        }

        if (!string.IsNullOrWhiteSpace(request.RowVersion) &&
            Convert.ToBase64String(achievement.RowVersion) != request.RowVersion)
        {
            return Result<AchievementAdminResponse>.Failure(
                Error.Conflict("concurrency", "الإنجاز اتعدّل من حد تاني. حدّث الصفحة وجرّب تاني."));
        }

        var normalised = AchievementCodes.Normalise(request);
        if (normalised.IsFailure)
        {
            return Result<AchievementAdminResponse>.Failure(normalised.Error);
        }

        var value = normalised.Value;
        if (await achievements.SlugExistsAsync(value.Slug, id, cancellationToken))
        {
            return Result<AchievementAdminResponse>.Failure(
                Error.Duplicate($"الرابط {value.Slug} مستخدم في إنجاز تاني"));
        }

        if (request.ProjectId is { } projectId &&
            await projects.FindAsync(projectId, cancellationToken) is null)
        {
            return Result<AchievementAdminResponse>.Failure(
                Error.Validation("projectId", "المشروع المختار مش موجود"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<AchievementAdminResponse>.Failure(codeRefusal);
        }

        achievement.ProjectId = request.ProjectId;
        achievement.Slug = value.Slug;
        achievement.NameAr = value.NameAr;
        achievement.NameEn = AchievementCodes.Blank(request.NameEn);
        achievement.Kind = AchievementCodes.KindFromCode(request.Kind);
        achievement.LocationLineAr = AchievementCodes.Blank(request.LocationLineAr);
        achievement.DescriptionAr = AchievementCodes.Blank(request.DescriptionAr);
        achievement.SourceUrl = value.SourceUrl;
        achievement.ImageUrl = value.ImageUrl;
        achievement.ImageRightsNote = value.ImageRightsNote;
        achievement.SortOrder = request.SortOrder;
        achievement.VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus);
        achievement.UpdatedAtUtc = clock.UtcNow;
        achievement.UpdatedByUserId = currentUser.UserId;

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var row = await achievements.GetForAdminAsync(id, cancellationToken);
        return row is null
            ? Result<AchievementAdminResponse>.Failure(Error.NotFound("الإنجاز غير موجود"))
            : Result<AchievementAdminResponse>.Success(AchievementAdminResponse.From(row));
    }
}

public sealed record SetAchievementPublishedRequest
{
    public bool IsPublished { get; init; }

    public string? RowVersion { get; init; }
}

/// <summary>
/// The publish decision, which is the server's and not the screen's. An item goes live only when
/// the office's source page is recorded, the item is not unverified, and any image it carries has
/// the note that says where the right to show it came from.
/// </summary>
public sealed class SetAchievementPublishedHandler(
    IAchievementRepository achievements,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser)
    : IUseCaseHandler<(int Id, SetAchievementPublishedRequest Request), AchievementAdminResponse>
{
    public async Task<Result<AchievementAdminResponse>> HandleAsync(
        (int Id, SetAchievementPublishedRequest Request) command,
        CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<AchievementAdminResponse>.Failure(Error.Forbidden());
        }

        var (id, request) = command;
        var achievement = await achievements.GetForUpdateAsync(id, cancellationToken);
        if (achievement is null)
        {
            return Result<AchievementAdminResponse>.Failure(Error.NotFound("الإنجاز غير موجود"));
        }

        if (!string.IsNullOrWhiteSpace(request.RowVersion) &&
            Convert.ToBase64String(achievement.RowVersion) != request.RowVersion)
        {
            return Result<AchievementAdminResponse>.Failure(
                Error.Conflict("concurrency", "الإنجاز اتعدّل من حد تاني. حدّث الصفحة وجرّب تاني."));
        }

        if (request.IsPublished)
        {
            if (string.IsNullOrWhiteSpace(achievement.SourceUrl))
            {
                return Result<AchievementAdminResponse>.Failure(
                    Error.Validation("sourceUrl", "مينفعش ينشر من غير رابط الصفحة على موقع المجموعة"));
            }

            if (achievement.VerificationStatus == VerificationStatus.Unverified)
            {
                return Result<AchievementAdminResponse>.Failure(
                    Error.Validation("verificationStatus", "الإنجاز لسه مش متأكد، حدّد حالة التأكيد الأول"));
            }

            if (!string.IsNullOrWhiteSpace(achievement.ImageUrl) &&
                string.IsNullOrWhiteSpace(achievement.ImageRightsNote))
            {
                return Result<AchievementAdminResponse>.Failure(
                    Error.Validation("imageRightsNote", "الصورة محتاجة ملاحظة بحق استخدامها قبل النشر"));
            }

            achievement.IsPublished = true;
            achievement.LastVerifiedAtUtc = clock.UtcNow;
        }
        else
        {
            achievement.IsPublished = false;
        }

        achievement.UpdatedAtUtc = clock.UtcNow;
        achievement.UpdatedByUserId = currentUser.UserId;
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var row = await achievements.GetForAdminAsync(id, cancellationToken);
        return row is null
            ? Result<AchievementAdminResponse>.Failure(Error.NotFound("الإنجاز غير موجود"))
            : Result<AchievementAdminResponse>.Success(AchievementAdminResponse.From(row));
    }
}

public sealed record MoveAchievementRequest(bool MoveUp);

/// <summary>
/// Reordering, so the section can be arranged without a deploy. Two rows swap places in the order
/// the office sees; when both carry the same sort order the visible order comes from the name, so
/// the moved row takes the slot just above or below its neighbour instead.
/// </summary>
public sealed class MoveAchievementHandler(
    IAchievementRepository achievements,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser)
    : IUseCaseHandler<(int Id, MoveAchievementRequest Request), IReadOnlyList<AchievementAdminResponse>>
{
    public async Task<Result<IReadOnlyList<AchievementAdminResponse>>> HandleAsync(
        (int Id, MoveAchievementRequest Request) command,
        CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<IReadOnlyList<AchievementAdminResponse>>.Failure(Error.Forbidden());
        }

        var (id, request) = command;
        var achievement = await achievements.GetForUpdateAsync(id, cancellationToken);
        if (achievement is null)
        {
            return Result<IReadOnlyList<AchievementAdminResponse>>.Failure(
                Error.NotFound("الإنجاز غير موجود"));
        }

        var neighbour = await achievements.GetNeighbourAsync(id, request.MoveUp, cancellationToken);
        if (neighbour is null)
        {
            // Already at the edge. Not an error: the screen simply has nowhere to move it.
            var unchanged = await achievements.GetForAdminAsync(cancellationToken);
            return Result<IReadOnlyList<AchievementAdminResponse>>.Success(
                unchanged.Select(AchievementAdminResponse.From).ToList());
        }

        var now = clock.UtcNow;
        if (neighbour.SortOrder == achievement.SortOrder)
        {
            achievement.SortOrder = request.MoveUp
                ? (short)(neighbour.SortOrder - 1)
                : (short)(neighbour.SortOrder + 1);
        }
        else
        {
            (achievement.SortOrder, neighbour.SortOrder) = (neighbour.SortOrder, achievement.SortOrder);
            neighbour.UpdatedAtUtc = now;
            neighbour.UpdatedByUserId = currentUser.UserId;
        }

        achievement.UpdatedAtUtc = now;
        achievement.UpdatedByUserId = currentUser.UserId;
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var rows = await achievements.GetForAdminAsync(cancellationToken);
        return Result<IReadOnlyList<AchievementAdminResponse>>.Success(
            rows.Select(AchievementAdminResponse.From).ToList());
    }
}

internal static class AchievementCodes
{
    private static readonly Regex SlugShape = new("^[a-z0-9]+(-[a-z0-9]+)*$", RegexOptions.Compiled);

    internal static string? Blank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    internal static string KindCode(AchievementKind kind) => kind switch
    {
        AchievementKind.Mall => "mall",
        AchievementKind.Brand => "brand",
        AchievementKind.Other => "other",
        _ => "project",
    };

    internal static AchievementKind KindFromCode(string? code) => code switch
    {
        "mall" => AchievementKind.Mall,
        "brand" => AchievementKind.Brand,
        "other" => AchievementKind.Other,
        _ => AchievementKind.Project,
    };

    internal static Result<(string Slug, string NameAr, string? SourceUrl, string? ImageUrl, string? ImageRightsNote)> Normalise(
        SaveAchievementRequest request)
    {
        var name = (request.NameAr ?? string.Empty).Trim();
        if (name.Length < 2)
        {
            return Result<(string, string, string?, string?, string?)>.Failure(
                Error.Validation("nameAr", "اسم الإنجاز مطلوب"));
        }

        var slug = (request.Slug ?? string.Empty).Trim().ToLowerInvariant();
        if (slug.Length == 0 || !SlugShape.IsMatch(slug) || slug.Length > 180)
        {
            return Result<(string, string, string?, string?, string?)>.Failure(
                Error.Validation("slug", "الرابط بحروف إنجليزي صغيرة وأرقام وشرطات بس"));
        }

        var sourceUrl = Blank(request.SourceUrl);
        var imageUrl = Blank(request.ImageUrl);
        var rightsNote = Blank(request.ImageRightsNote);
        if (imageUrl is not null && rightsNote is null)
        {
            return Result<(string, string, string?, string?, string?)>.Failure(
                Error.Validation("imageRightsNote", "الصورة محتاجة ملاحظة بحق استخدامها"));
        }

        return Result<(string, string, string?, string?, string?)>.Success((slug, name, sourceUrl, imageUrl, rightsNote));
    }
}
