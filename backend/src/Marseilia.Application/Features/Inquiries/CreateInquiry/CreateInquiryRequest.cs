namespace Marseilia.Application.Features.Inquiries.CreateInquiry;

/// <summary>
/// The public inquiry form. Three fields are visible and the rest sit behind "تفاصيل
/// أكثر": on a 3G phone in Mahalla, every extra field costs a lead.
/// </summary>
public sealed record CreateInquiryRequest
{
    public string Kind { get; init; } = "property_enquiry";

    public string? PropertyReference { get; init; }

    public string? FullName { get; init; }

    public string Phone { get; init; } = string.Empty;

    public string? Email { get; init; }

    public string? Message { get; init; }

    public decimal? BudgetMin { get; init; }

    public decimal? BudgetMax { get; init; }

    public byte? BedroomsWanted { get; init; }

    public string Source { get; init; } = "website_form";

    public string? SourceDetail { get; init; }

    public bool Consent { get; init; }

    public string ConsentVersion { get; init; } = "ar-v1";

    /// <summary>A field a person never fills. A bot fills it and is caught silently.</summary>
    public string? Honeypot { get; init; }

    public DateTimeOffset? FormRenderedAt { get; init; }

    /// <summary>From the Idempotency-Key header, set by the controller, never by the body.</summary>
    public string? IdempotencyKey { get; init; }
}

public sealed record CreateInquiryResponse(
    string InquiryReference,
    string? LeadReference,
    string ExpectedResponseAr,
    bool IsDuplicate);
