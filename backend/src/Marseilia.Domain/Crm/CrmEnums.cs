namespace Marseilia.Domain.Crm;

public enum LeadIntent
{
    Buy = 0,
    Rent = 1,
    Sell = 2,
    Invest = 3,
    Other = 4,
}

public enum LeadStage
{
    New = 0,
    Contacted = 1,
    Qualified = 2,
    Viewing = 3,
    Offer = 4,
    Won = 5,
    Lost = 6,
}

public enum LostReason
{
    PriceTooHigh = 0,
    ChoseOtherOffice = 1,
    ChoseOtherProperty = 2,
    FinancingFailed = 3,
    NoResponse = 4,
    NotReady = 5,
    Other = 6,
}

public enum InquiryKind
{
    PropertyEnquiry = 0,
    BuyerRequest = 1,
    OwnerRequest = 2,
    ContactMessage = 3,
    WhatsAppClick = 4,
}

public enum InquiryStatus
{
    New = 0,
    Linked = 1,
    Duplicate = 2,
    Spam = 3,
    Discarded = 4,
}

public enum ActivityKind
{
    Call = 0,
    WhatsApp = 1,
    Meeting = 2,
    Note = 3,
    Email = 4,
    Viewing = 5,
    System = 6,
}

public enum TaskType
{
    Call = 0,
    WhatsApp = 1,
    Meeting = 2,
    Viewing = 3,
    FollowUp = 4,
    Document = 5,
    Other = 6,
}

public enum CrmTaskStatus
{
    Open = 0,
    Done = 1,
    Cancelled = 2,
}

public enum ViewingOutcome
{
    Scheduled = 0,
    Attended = 1,
    NoShow = 2,
    Cancelled = 3,
}

public enum DealType
{
    Sale = 0,
    Rent = 1,
}

public static class CrmEnumCodes
{
    public static string ToCode(this LeadIntent value) => value switch
    {
        LeadIntent.Rent => "rent",
        LeadIntent.Sell => "sell",
        LeadIntent.Invest => "invest",
        LeadIntent.Other => "other",
        _ => "buy",
    };

    public static string ToCode(this LeadStage value) => value switch
    {
        LeadStage.Contacted => "contacted",
        LeadStage.Qualified => "qualified",
        LeadStage.Viewing => "viewing",
        LeadStage.Offer => "offer",
        LeadStage.Won => "won",
        LeadStage.Lost => "lost",
        _ => "new",
    };

    public static LeadStage StageFromCode(string? code) => code switch
    {
        "contacted" => LeadStage.Contacted,
        "qualified" => LeadStage.Qualified,
        "viewing" => LeadStage.Viewing,
        "offer" => LeadStage.Offer,
        "won" => LeadStage.Won,
        "lost" => LeadStage.Lost,
        _ => LeadStage.New,
    };

    public static string ToCode(this LostReason value) => value switch
    {
        LostReason.PriceTooHigh => "price_too_high",
        LostReason.ChoseOtherOffice => "chose_other_office",
        LostReason.ChoseOtherProperty => "chose_other_property",
        LostReason.FinancingFailed => "financing_failed",
        LostReason.NoResponse => "no_response",
        LostReason.NotReady => "not_ready",
        _ => "other",
    };

    public static LostReason? LostReasonFromCode(string? code) => code switch
    {
        "price_too_high" => LostReason.PriceTooHigh,
        "chose_other_office" => LostReason.ChoseOtherOffice,
        "chose_other_property" => LostReason.ChoseOtherProperty,
        "financing_failed" => LostReason.FinancingFailed,
        "no_response" => LostReason.NoResponse,
        "not_ready" => LostReason.NotReady,
        "other" => LostReason.Other,
        _ => null,
    };

    public static string ToCode(this InquiryKind value) => value switch
    {
        InquiryKind.BuyerRequest => "buyer_request",
        InquiryKind.OwnerRequest => "owner_request",
        InquiryKind.ContactMessage => "contact_message",
        InquiryKind.WhatsAppClick => "whatsapp_click",
        _ => "property_enquiry",
    };

    public static string ToCode(this InquiryStatus value) => value switch
    {
        InquiryStatus.Linked => "linked",
        InquiryStatus.Duplicate => "duplicate",
        InquiryStatus.Spam => "spam",
        InquiryStatus.Discarded => "discarded",
        _ => "new",
    };

    public static string ToCode(this ActivityKind value) => value switch
    {
        ActivityKind.WhatsApp => "whatsapp",
        ActivityKind.Meeting => "meeting",
        ActivityKind.Note => "note",
        ActivityKind.Email => "email",
        ActivityKind.Viewing => "viewing",
        ActivityKind.System => "system",
        _ => "call",
    };

    public static string ToCode(this TaskType value) => value switch
    {
        TaskType.WhatsApp => "whatsapp",
        TaskType.Meeting => "meeting",
        TaskType.Viewing => "viewing",
        TaskType.FollowUp => "follow_up",
        TaskType.Document => "document",
        TaskType.Other => "other",
        _ => "call",
    };

    public static string ToCode(this CrmTaskStatus value) => value switch
    {
        CrmTaskStatus.Done => "done",
        CrmTaskStatus.Cancelled => "cancelled",
        _ => "open",
    };

    public static string ToCode(this ViewingOutcome value) => value switch
    {
        ViewingOutcome.Attended => "attended",
        ViewingOutcome.NoShow => "no_show",
        ViewingOutcome.Cancelled => "cancelled",
        _ => "scheduled",
    };

    public static string ToCode(this DealType value) => value == DealType.Rent ? "rent" : "sale";
}
