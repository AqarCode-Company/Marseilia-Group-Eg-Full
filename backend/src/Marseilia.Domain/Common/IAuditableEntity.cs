namespace Marseilia.Domain.Common;

/// <summary>Every row staff can edit carries who created and last changed it.</summary>
public interface IAuditableEntity
{
    DateTimeOffset CreatedAtUtc { get; set; }

    int? CreatedByUserId { get; set; }

    DateTimeOffset UpdatedAtUtc { get; set; }

    int? UpdatedByUserId { get; set; }
}
