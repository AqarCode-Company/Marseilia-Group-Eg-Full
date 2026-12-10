using Marseilia.Domain.Common;

namespace Marseilia.Domain.Reference;

/// <summary>Lookup the office may extend: apartment, villa, shop, land.</summary>
public sealed class PropertyType : Entity<byte>
{
    public string Code { get; set; } = string.Empty;

    public string LabelAr { get; set; } = string.Empty;

    public string? LabelEn { get; set; }

    public short SortOrder { get; set; }

    public bool IsActive { get; set; } = true;
}

/// <summary>Lookup the office may extend: elevator, garden, guard.</summary>
public sealed class Amenity : Entity<byte>
{
    public string Code { get; set; } = string.Empty;

    public string LabelAr { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;
}

public enum LocationKind
{
    City = 0,
    District = 1,
    Street = 2,
}

/// <summary>
/// The location tree: city, district, street. Only places the research actually
/// observed are seeded, and each carries a verification status.
/// </summary>
public sealed class Location : Entity<int>
{
    public int? ParentId { get; set; }

    public LocationKind Kind { get; set; }

    public string NameAr { get; set; } = string.Empty;

    public string? NameEn { get; set; }

    public decimal? Latitude { get; set; }

    public decimal? Longitude { get; set; }

    public bool IsActive { get; set; } = true;

    public short SortOrder { get; set; }

    public VerificationStatus VerificationStatus { get; set; } = VerificationStatus.Unverified;

    public DateTimeOffset CreatedAtUtc { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public Location? Parent { get; set; }

    public ICollection<Location> Children { get; set; } = new List<Location>();
}

/// <summary>A developer whose project the office sells, such as the Grand View reference.</summary>
public sealed class Developer : Entity<int>
{
    public string NameAr { get; set; } = string.Empty;

    public string? NameEn { get; set; }

    public string? Website { get; set; }

    public string? PhoneE164 { get; set; }

    public string? Notes { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTimeOffset CreatedAtUtc { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }
}

public enum ProjectStatus
{
    Unverified = 0,
    Planned = 1,
    UnderConstruction = 2,
    Ready = 3,
}

/// <summary>
/// A compound or development the office markets. It cannot be published while its
/// verification status is Unverified: the Grand View relationship is only Possible
/// in the research.
/// </summary>
public sealed class Project : Entity<int>, IAuditableEntity, ISoftDeletable, IHasRowVersion
{
    public int? DeveloperId { get; set; }

    public string NameAr { get; set; } = string.Empty;

    public string? NameEn { get; set; }

    public string Slug { get; set; } = string.Empty;

    public int? LocationId { get; set; }

    public string? DescriptionAr { get; set; }

    /// <summary>The English description, written from the project's own English page.</summary>
    public string? DescriptionEn { get; set; }

    public DateOnly? DeliveryDate { get; set; }

    public ProjectStatus Status { get; set; } = ProjectStatus.Unverified;

    public bool IsPublished { get; set; }

    public VerificationStatus VerificationStatus { get; set; } = VerificationStatus.Unverified;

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
            return Result.Failure(Error.InvalidTransition(
                "مينفعش ننشر مشروع لسه مش متأكدين منه"));
        }

        IsPublished = true;
        return Result.Success();
    }
}

/// <summary>Where a lead came from: website form, WhatsApp, a phone call, a walk-in.</summary>
public sealed class LeadSource : Entity<short>
{
    public string Code { get; set; } = string.Empty;

    public string LabelAr { get; set; } = string.Empty;

    public string? LabelEn { get; set; }

    public string? Campaign { get; set; }

    public bool IsActive { get; set; } = true;

    public short SortOrder { get; set; }
}
