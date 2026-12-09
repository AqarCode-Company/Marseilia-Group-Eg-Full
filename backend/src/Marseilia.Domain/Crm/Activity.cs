using Marseilia.Domain.Common;

namespace Marseilia.Domain.Crm;

/// <summary>One thing that happened with a lead, contact or property: a call, a note, a viewing.</summary>
public sealed class Activity : Entity<long>
{
    public long? LeadId { get; set; }

    public long? ContactId { get; set; }

    public long? PropertyId { get; set; }

    public ActivityKind Kind { get; set; }

    public string? Direction { get; set; }

    public string? Body { get; set; }

    public DateTimeOffset OccurredAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }
}
