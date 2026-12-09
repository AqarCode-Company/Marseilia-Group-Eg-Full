using Marseilia.Domain.Common;

namespace Marseilia.Domain.Crm;

/// <summary>
/// A qualified demand. The stage rules are the office's rules: a lead cannot be
/// lost without a reason, and cannot move to offer without a specific property.
/// </summary>
public sealed class Lead : Entity<long>, IAuditableEntity, ISoftDeletable, IHasRowVersion
{
    private Lead()
    {
    }

    public long ContactId { get; private set; }

    public LeadIntent Intent { get; private set; }

    public LeadStage Stage { get; private set; } = LeadStage.New;

    public long? PropertyId { get; private set; }

    public int? ProjectId { get; private set; }

    public short? SourceId { get; private set; }

    public string? SourceDetail { get; private set; }

    public decimal? BudgetMin { get; private set; }

    public decimal? BudgetMax { get; private set; }

    public byte? BedroomsWanted { get; private set; }

    public decimal? AreaMinSqm { get; private set; }

    /// <summary>Comma-separated location ids, kept as text because the list is a preference, not a relation.</summary>
    public string? PreferredLocationIds { get; private set; }

    public string? Timeline { get; private set; }

    public string? Requirements { get; private set; }

    public int? AssignedAgentId { get; private set; }

    public DateTimeOffset? FirstResponseAtUtc { get; private set; }

    /// <summary>Mirror of the earliest open task, maintained by a database trigger.</summary>
    public DateTimeOffset? NextActionAtUtc { get; set; }

    public TaskType? NextActionType { get; set; }

    public DateTimeOffset StageChangedAtUtc { get; private set; }

    public LostReason? LostReasonCode { get; private set; }

    public DateTimeOffset? ClosedAtUtc { get; private set; }

    public byte[] RowVersion { get; set; } = [];

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }

    public bool IsDeleted { get; set; }

    public DateTimeOffset? DeletedAtUtc { get; set; }

    public int? DeletedByUserId { get; set; }

    public Contact? Contact { get; private set; }

    public bool IsClosed => ClosedAtUtc is not null;

    /// <summary>
    /// The contact this lead belongs to, for a contact the database has not issued an id for yet.
    ///
    /// <see cref="Create"/> takes the contact's id, which is 0 until the contact is saved. Handing
    /// over the object instead puts the relationship in front of the persistence layer, so it writes
    /// the contact first and fills the foreign key from the row it just created, rather than sending
    /// a lead that points at nothing.
    /// </summary>
    public void AttachContact(Contact contact)
    {
        Contact = contact;
        ContactId = contact.Id;
    }

    public static Lead Create(
        long contactId,
        LeadIntent intent,
        short? sourceId,
        string? sourceDetail,
        DateTimeOffset atUtc,
        int? byUserId,
        long? propertyId = null,
        int? assignedAgentId = null) => new()
    {
        ContactId = contactId,
        Intent = intent,
        Stage = LeadStage.New,
        SourceId = sourceId,
        SourceDetail = sourceDetail,
        PropertyId = propertyId,
        AssignedAgentId = assignedAgentId,
        StageChangedAtUtc = atUtc,
        CreatedAtUtc = atUtc,
        UpdatedAtUtc = atUtc,
        CreatedByUserId = byUserId,
        UpdatedByUserId = byUserId,
    };

    public void SetRequirements(
        decimal? budgetMin,
        decimal? budgetMax,
        byte? bedroomsWanted,
        decimal? areaMinSqm,
        string? preferredLocationIds,
        string? timeline,
        string? requirements)
    {
        BudgetMin = budgetMin;
        BudgetMax = budgetMax;
        BedroomsWanted = bedroomsWanted;
        AreaMinSqm = areaMinSqm;
        PreferredLocationIds = preferredLocationIds;
        Timeline = timeline;
        Requirements = requirements;
    }

    public void LinkProperty(long? propertyId) => PropertyId = propertyId;

    /// <summary>
    /// The stage transition rules. Returns a failed result for a refusal; the caller
    /// maps it to 409 or 422 and writes nothing.
    /// </summary>
    public Result ChangeStage(
        LeadStage next,
        LostReason? lostReason,
        string? note,
        DateTimeOffset atUtc,
        int? byUserId)
    {
        if (Stage is LeadStage.Won or LeadStage.Lost)
        {
            return Result.Failure(Error.InvalidTransition("الطلب مقفول، مينفعش تغيّر مرحلته"));
        }

        if (next == LeadStage.Offer && PropertyId is null)
        {
            return Result.Failure(Error.InvalidTransition("عرض السعر لازم يكون على عقار محدد"));
        }

        if (next == LeadStage.Lost && lostReason is null)
        {
            return Result.Failure(Error.Validation("lostReason", "لازم تحدد سبب الخسارة"));
        }

        if (next == Stage)
        {
            return Result.Failure(Error.InvalidTransition("الطلب في نفس المرحلة بالفعل"));
        }

        Stage = next;
        LostReasonCode = next == LeadStage.Lost ? lostReason : null;
        ClosedAtUtc = next is LeadStage.Won or LeadStage.Lost ? atUtc : null;
        StageChangedAtUtc = atUtc;
        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
        _ = note;
        return Result.Success();
    }

    public void Assign(int? agentId, DateTimeOffset atUtc, int? byUserId)
    {
        AssignedAgentId = agentId;
        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
    }

    public void RecordFirstResponse(DateTimeOffset atUtc)
    {
        FirstResponseAtUtc ??= atUtc;
    }

    public void MarkMergedInto(long survivorLeadId, DateTimeOffset atUtc, int? byUserId)
    {
        IsDeleted = true;
        DeletedAtUtc = atUtc;
        DeletedByUserId = byUserId;
        Requirements = $"[merged into lead {survivorLeadId}] {Requirements}".Trim();
    }
}
