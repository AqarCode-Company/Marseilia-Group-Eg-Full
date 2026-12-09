using Marseilia.Domain.Common;

namespace Marseilia.Domain.Achievements;

/// <summary>What a record in this section actually is. The classification is the office's to correct.</summary>
public enum AchievementKind
{
    Project = 0,
    Mall = 1,
    Brand = 2,
    Other = 3,
}

/// <summary>
/// One item the group publishes in its achievements section. The words are the group's: a name, and
/// the one line the group prints under it. Nothing here is a photograph or a mark, because the marks
/// belong to the group and this office has not been given them; an image column exists so the
/// decision has somewhere to land when it is made.
/// </summary>
public sealed class Achievement : Entity<int>, IAuditableEntity, ISoftDeletable, IHasRowVersion
{
    public string Slug { get; set; } = string.Empty;

    /// <summary>The group's own name for the item, verbatim.</summary>
    public string NameAr { get; set; } = string.Empty;

    public string? NameEn { get; set; }

    public AchievementKind Kind { get; set; } = AchievementKind.Project;

    /// <summary>The location line the group prints, or nothing. Never filled in by us.</summary>
    public string? LocationLineAr { get; set; }

    /// <summary>The descriptive line the group prints, or nothing.</summary>
    public string? DescriptionAr { get; set; }

    /// <summary>The group's own page for this item.</summary>
    public string? SourceUrl { get; set; }

    /// <summary>
    /// A mark or photograph. Null everywhere until the group gives permission and the permission is
    /// recorded next to it; the page renders nothing rather than a placeholder when it is null.
    /// </summary>
    public string? ImageUrl { get; set; }

    /// <summary>Where the right to show that image came from. Null means no right recorded.</summary>
    public string? ImageRightsNote { get; set; }

    /// <summary>
    /// The project this item is, when the office says it is one. Null everywhere else: a logo is not
    /// a completed project, and the link is a decision someone makes rather than a guess we derive
    /// from a name.
    /// </summary>
    public int? ProjectId { get; set; }

    public short SortOrder { get; set; }

    public bool IsPublished { get; set; }

    public VerificationStatus VerificationStatus { get; set; } = VerificationStatus.Unverified;

    public DateTimeOffset? LastVerifiedAtUtc { get; set; }

    public byte[] RowVersion { get; set; } = [];

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }

    public bool IsDeleted { get; set; }

    public DateTimeOffset? DeletedAtUtc { get; set; }

    public int? DeletedByUserId { get; set; }

    public Result Publish()
    {
        if (VerificationStatus == VerificationStatus.Unverified)
        {
            return Result.Failure(Error.InvalidTransition("البند ده لسه مش متأكدين منه، مينفعش ينشر"));
        }

        if (string.IsNullOrWhiteSpace(SourceUrl))
        {
            return Result.Failure(Error.InvalidTransition("البند لازم يكون معاه مصدره المنشور"));
        }

        if (!string.IsNullOrWhiteSpace(ImageUrl) && string.IsNullOrWhiteSpace(ImageRightsNote))
        {
            return Result.Failure(Error.InvalidTransition(
                "مفيش صورة تتنشر من غير ما نكتب إذن استخدامها"));
        }

        IsPublished = true;
        return Result.Success();
    }
}
