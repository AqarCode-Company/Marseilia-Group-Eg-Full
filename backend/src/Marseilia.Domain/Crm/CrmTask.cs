using Marseilia.Domain.Common;

namespace Marseilia.Domain.Crm;

/// <summary>
/// The next action, as a real row, so it can be rescheduled, snoozed with a reason
/// and counted. Leads.NextActionAtUtc mirrors the earliest open one.
/// </summary>
public sealed class CrmTask : Entity<long>, IAuditableEntity, IHasRowVersion
{
    private CrmTask()
    {
    }

    public long? LeadId { get; private set; }

    public long? PropertyId { get; private set; }

    public int AssignedAgentId { get; private set; }

    public TaskType Type { get; private set; }

    public string Title { get; private set; } = string.Empty;

    public DateTimeOffset DueAtUtc { get; private set; }

    public CrmTaskStatus Status { get; private set; } = CrmTaskStatus.Open;

    public DateTimeOffset? CompletedAtUtc { get; private set; }

    public int? CompletedByUserId { get; private set; }

    public string? SnoozeReason { get; private set; }

    public string? Notes { get; private set; }

    public byte[] RowVersion { get; set; } = [];

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }

    public static Result<CrmTask> Create(
        int assignedAgentId,
        TaskType type,
        string title,
        DateTimeOffset dueAtUtc,
        DateTimeOffset atUtc,
        int? byUserId,
        long? leadId = null,
        long? propertyId = null,
        string? notes = null)
    {
        if (leadId is null && propertyId is null)
        {
            return Result<CrmTask>.Failure(Error.Validation("leadId", "المهمة لازم تكون مرتبطة بعميل أو عقار"));
        }

        if (string.IsNullOrWhiteSpace(title))
        {
            return Result<CrmTask>.Failure(Error.Validation("title", "اكتب عنوان للمهمة"));
        }

        return Result<CrmTask>.Success(new CrmTask
        {
            LeadId = leadId,
            PropertyId = propertyId,
            AssignedAgentId = assignedAgentId,
            Type = type,
            Title = title.Trim(),
            DueAtUtc = dueAtUtc,
            Notes = notes,
            Status = CrmTaskStatus.Open,
            CreatedAtUtc = atUtc,
            UpdatedAtUtc = atUtc,
            CreatedByUserId = byUserId,
            UpdatedByUserId = byUserId,
        });
    }

    public Result Complete(DateTimeOffset atUtc, int? byUserId)
    {
        if (Status != CrmTaskStatus.Open)
        {
            return Result.Failure(Error.InvalidTransition("المهمة مقفولة بالفعل"));
        }

        Status = CrmTaskStatus.Done;
        CompletedAtUtc = atUtc;
        CompletedByUserId = byUserId;
        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
        return Result.Success();
    }

    public Result Snooze(DateTimeOffset newDueAtUtc, string reason, DateTimeOffset atUtc, int? byUserId)
    {
        if (string.IsNullOrWhiteSpace(reason))
        {
            return Result.Failure(Error.Validation("snoozeReason", "لازم تكتب سبب التأجيل"));
        }

        DueAtUtc = newDueAtUtc;
        SnoozeReason = reason.Trim();
        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
        return Result.Success();
    }
}
