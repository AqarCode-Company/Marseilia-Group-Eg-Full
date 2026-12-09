using Marseilia.Domain.Common;

namespace Marseilia.Domain.Properties;

/// <summary>One stored photo derivative set. Metadata in SQL Server, bytes in object storage.</summary>
public sealed class PropertyMedia : Entity<long>
{
    public long PropertyId { get; set; }

    public string StorageKey { get; set; } = string.Empty;

    public string ContentType { get; set; } = string.Empty;

    public int ByteSize { get; set; }

    public int? Width { get; set; }

    public int? Height { get; set; }

    public short SortOrder { get; set; }

    public bool IsPrimary { get; set; }

    /// <summary>Written by the agent ("صالة الشقة"), required before publish.</summary>
    public string? AltAr { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }
}
