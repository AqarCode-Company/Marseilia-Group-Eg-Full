using Marseilia.Domain.Common;

namespace Marseilia.Domain.Properties;

/// <summary>
/// Append-only record of a status or price change, on top of the generic audit log.
/// This is the table the office reads when a customer says "the price was different".
/// </summary>
public sealed class PropertyStatusHistory : Entity<long>
{
    public long PropertyId { get; set; }

    public PropertyStatus? OldStatus { get; set; }

    public PropertyStatus? NewStatus { get; set; }

    public decimal? OldPrice { get; set; }

    public decimal? NewPrice { get; set; }

    public string? Note { get; set; }

    public int? ChangedByUserId { get; set; }

    public DateTimeOffset ChangedAtUtc { get; set; }
}
