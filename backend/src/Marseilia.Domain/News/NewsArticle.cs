using Marseilia.Domain.Common;

namespace Marseilia.Domain.News;

/// <summary>
/// A story the group published, kept as it was published: the office republishes what the group
/// said, with the address it said it at, rather than writing news of its own.
///
/// Two fields carry the honesty of this record. <see cref="PublishedAtUtc"/> is the original
/// publication date, never the date the row was created, so a 2024 story cannot read as new.
/// <see cref="SourceUrl"/> is the page the words came from; an article without one cannot be
/// published, because nothing would say where it came from.
/// </summary>
public sealed class NewsArticle : Entity<int>, IAuditableEntity, ISoftDeletable, IHasRowVersion
{
    public string Slug { get; set; } = string.Empty;

    public string TitleAr { get; set; } = string.Empty;

    public string? TitleEn { get; set; }

    public string? ExcerptAr { get; set; }

    public string? BodyAr { get; set; }

    public string? HeroImageUrl { get; set; }

    /// <summary>The group's own page for this story.</summary>
    public string? SourceUrl { get; set; }

    /// <summary>When the group published it, not when this row was written.</summary>
    public DateTimeOffset PublishedAtUtc { get; set; }

    public bool IsPublished { get; set; }

    public short SortOrder { get; set; }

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

    /// <summary>
    /// Takes a story off the public archive. Withdrawing is allowed without the checks publishing
    /// needs: a story whose source has gone stale is exactly the one that has to come down.
    /// </summary>
    public void Unpublish() => IsPublished = false;

    public Result Publish()
    {
        if (VerificationStatus == VerificationStatus.Unverified)
        {
            return Result.Failure(Error.InvalidTransition(
                "الخبر ده لسه مش متأكدين منه، مينفعش ينشر"));
        }

        if (string.IsNullOrWhiteSpace(SourceUrl))
        {
            return Result.Failure(Error.InvalidTransition(
                "الخبر لازم يكون معاه مصدره المنشور"));
        }

        IsPublished = true;
        return Result.Success();
    }
}
