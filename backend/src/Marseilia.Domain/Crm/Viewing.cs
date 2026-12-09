using Marseilia.Domain.Common;

namespace Marseilia.Domain.Crm;

/// <summary>A scheduled visit to a unit. Every viewing also creates a task of type viewing.</summary>
public sealed class Viewing : Entity<long>
{
    public long LeadId { get; set; }

    public long PropertyId { get; set; }

    public int AgentId { get; set; }

    public DateTimeOffset ScheduledAtUtc { get; set; }

    public ViewingOutcome Outcome { get; set; } = ViewingOutcome.Scheduled;

    public string? Feedback { get; set; }

    public DateTimeOffset? CompletedAtUtc { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public void RecordOutcome(ViewingOutcome outcome, string? feedback, DateTimeOffset atUtc)
    {
        Outcome = outcome;
        Feedback = feedback;
        CompletedAtUtc = outcome == ViewingOutcome.Scheduled ? null : atUtc;
    }
}
