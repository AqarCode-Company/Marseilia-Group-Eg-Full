using Marseilia.Application.Common.Models;

namespace Marseilia.Application.Features.Crm;

public sealed record LeadListItem
{
    public long Id { get; init; }

    public string Reference { get; init; } = string.Empty;

    public string ContactName { get; init; } = string.Empty;

    public string Phone { get; init; } = string.Empty;

    public string Stage { get; init; } = "new";

    public string Intent { get; init; } = "buy";

    public string Source { get; init; } = "website_form";

    public string? PropertyReference { get; init; }

    public DateTimeOffset? NextActionAtUtc { get; init; }

    public string? NextActionType { get; init; }

    public string? AssignedAgentName { get; init; }

    public DateTimeOffset CreatedAtUtc { get; init; }
}

public sealed record LeadListQuery : PagedQuery
{
    public static readonly string[] AllowedSorts = ["newest", "next_action", "updated"];

    public string? Stage { get; init; }

    public string? Source { get; init; }

    public string? Q { get; init; }

    public int? AssignedAgentId { get; init; }

    public bool OnlyOpen { get; init; } = true;

    public string Sort { get; init; } = "newest";
}

public sealed record LeadActivityItem(long Id, string Kind, string? Direction, string? Body, DateTimeOffset OccurredAtUtc);

public sealed record LeadTaskItem(long Id, string Type, string Title, DateTimeOffset DueAtUtc, string Status);

public sealed record LeadDetailResponse
{
    public long Id { get; init; }

    public string Reference { get; init; } = string.Empty;

    public string ContactName { get; init; } = string.Empty;

    public string Phone { get; init; } = string.Empty;

    public string? Email { get; init; }

    public string Stage { get; init; } = "new";

    public string Intent { get; init; } = "buy";

    public string Source { get; init; } = "website_form";

    public string? SourceDetail { get; init; }

    public string? Requirements { get; init; }

    public decimal? BudgetMin { get; init; }

    public decimal? BudgetMax { get; init; }

    public byte? BedroomsWanted { get; init; }

    public long? PropertyId { get; init; }

    public string? PropertyReference { get; init; }

    public string? AssignedAgentName { get; init; }

    public DateTimeOffset? NextActionAtUtc { get; init; }

    public DateTimeOffset CreatedAtUtc { get; init; }

    public DateTimeOffset? FirstResponseAtUtc { get; init; }

    public bool ConsentRecorded { get; init; }

    /// <summary>Echoed back on a stage change, so two people editing one lead get a 409.</summary>
    public string RowVersion { get; init; } = string.Empty;

    public IReadOnlyList<LeadActivityItem> Activities { get; init; } = [];

    public IReadOnlyList<LeadTaskItem> OpenTasks { get; init; } = [];
}

public sealed record FollowUpItem
{
    /// <summary>The task row itself: the dashboard closes or snoozes the follow-up by this id.</summary>
    public long TaskId { get; init; }

    public long LeadId { get; init; }

    public string ContactName { get; init; } = string.Empty;

    public string Phone { get; init; } = string.Empty;

    public string Stage { get; init; } = "new";

    public DateTimeOffset DueAtUtc { get; init; }

    public string? TaskType { get; init; }

    public string? TaskTitle { get; init; }

    public string? AssignedAgentName { get; init; }

    public bool IsOverdue { get; init; }
}

public sealed record InquiryListItem
{
    public long Id { get; init; }

    public string PublicReference { get; init; } = string.Empty;

    public string Kind { get; init; } = "property_enquiry";

    public string? FullName { get; init; }

    public string? Phone { get; init; }

    public string? Message { get; init; }

    public string? PropertyReference { get; init; }

    public string Status { get; init; } = "new";

    public long? LeadId { get; init; }

    public bool ConsentRecorded { get; init; }

    public DateTimeOffset CreatedAtUtc { get; init; }
}

public sealed record InquiryListQuery : PagedQuery
{
    public string? Status { get; init; }

    public string? Kind { get; init; }

    public string? Q { get; init; }
}

public sealed record StageCount(string Stage, int Count);

public sealed record AgentPerformance(string AgentName, int OpenLeads, int WonDeals, int OverdueTasks);

public sealed record StaleListing(long PropertyId, string ReferenceCode, string TitleAr, int DaysListed, int MediaCount);

public sealed record StreetPricing(string LocationNameAr, int ClosedDeals, decimal AveragePricePerSqm);

public sealed record ConversionFunnel(int Inquiries, int Leads, int Viewings, int DealsWon);

public sealed record ReportsResponse(
    IReadOnlyList<StageCount> Pipeline,
    IReadOnlyList<AgentPerformance> Agents,
    IReadOnlyList<StaleListing> StaleListings,
    IReadOnlyList<StreetPricing> StreetPricing,
    ConversionFunnel Funnel,
    DateTimeOffset GeneratedAtUtc);
