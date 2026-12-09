namespace Marseilia.Domain.Common;

/// <summary>Nothing in this product is hard-deleted except through the reviewed SQL scripts.</summary>
public interface ISoftDeletable
{
    bool IsDeleted { get; set; }

    DateTimeOffset? DeletedAtUtc { get; set; }

    int? DeletedByUserId { get; set; }
}
