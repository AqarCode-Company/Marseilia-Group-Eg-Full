using Marseilia.Domain.Common;

namespace Marseilia.Domain.Crm;

/// <summary>
/// The raw inbound event, stored before anyone qualifies it. Kept apart from leads
/// so a spam form, a WhatsApp click and a real enquiry all land somewhere and lead
/// quality can be measured against the form itself.
/// </summary>
public sealed class Inquiry : Entity<long>
{
    private Inquiry()
    {
    }

    public string PublicReference { get; private set; } = string.Empty;

    public InquiryKind Kind { get; private set; }

    public long? PropertyId { get; private set; }

    public int? ProjectId { get; private set; }

    public string? FullName { get; private set; }

    public string? PhoneRaw { get; private set; }

    public string? PhoneE164 { get; private set; }

    public string? Email { get; private set; }

    public string? Message { get; private set; }

    public decimal? BudgetMin { get; private set; }

    public decimal? BudgetMax { get; private set; }

    public byte? BedroomsWanted { get; private set; }

    public short? SourceId { get; private set; }

    public string? SourceDetail { get; private set; }

    /// <summary>Stored with the wording version: consent is an artefact, not a checkbox.</summary>
    public DateTimeOffset? ConsentAtUtc { get; private set; }

    public string? ConsentVersion { get; private set; }

    public string? UserAgentHash { get; private set; }

    public string? IpHash { get; private set; }

    public InquiryStatus Status { get; private set; } = InquiryStatus.New;

    public long? LeadId { get; private set; }

    public DateTimeOffset CreatedAtUtc { get; private set; }

    /// <summary>
    /// The only way an inquiry is created. Consent is mandatory for every kind
    /// except a WhatsApp click, which is attribution telemetry with no message.
    /// </summary>
    public static Result<Inquiry> Create(
        string publicReference,
        InquiryKind kind,
        bool consent,
        string? consentVersion,
        DateTimeOffset atUtc,
        long? propertyId = null,
        int? projectId = null,
        string? fullName = null,
        string? phoneRaw = null,
        string? phoneE164 = null,
        string? email = null,
        string? message = null,
        decimal? budgetMin = null,
        decimal? budgetMax = null,
        byte? bedroomsWanted = null,
        short? sourceId = null,
        string? sourceDetail = null,
        string? userAgentHash = null,
        string? ipHash = null)
    {
        if (kind != InquiryKind.WhatsAppClick && !consent)
        {
            return Result<Inquiry>.Failure(
                Error.Validation("consent", "لازم توافق على إننا نتواصل معاك"));
        }

        return Result<Inquiry>.Success(new Inquiry
        {
            PublicReference = publicReference,
            Kind = kind,
            PropertyId = propertyId,
            ProjectId = projectId,
            FullName = fullName?.Trim(),
            PhoneRaw = phoneRaw,
            PhoneE164 = phoneE164,
            Email = email,
            Message = message,
            BudgetMin = budgetMin,
            BudgetMax = budgetMax,
            BedroomsWanted = bedroomsWanted,
            SourceId = sourceId,
            SourceDetail = sourceDetail,
            ConsentAtUtc = kind == InquiryKind.WhatsAppClick ? null : atUtc,
            ConsentVersion = consentVersion,
            UserAgentHash = userAgentHash,
            IpHash = ipHash,
            CreatedAtUtc = atUtc,
        });
    }

    public Result LinkToLead(long leadId)
    {
        if (Status is InquiryStatus.Spam or InquiryStatus.Discarded)
        {
            return Result.Failure(Error.InvalidTransition("الطلب ده مرفوض، مينفعش يتحول لعميل"));
        }

        LeadId = leadId;
        Status = InquiryStatus.Linked;
        return Result.Success();
    }

    public void MarkAs(InquiryStatus status) => Status = status;
}
