using Marseilia.Application.Common.Models;
using Marseilia.Application.Features.Admin;
using Marseilia.Application.Features.Crm;

namespace Marseilia.Application.Common.Ports;

/// <summary>
/// The dashboard's read side. Every method projects straight to a DTO: no entity is
/// loaded to render a table, and no admin screen can accidentally trigger a write.
/// </summary>
public interface IAdminReadModel
{
    Task<PagedResult<AdminPropertyListItem>> ListPropertiesAsync(
        AdminPropertyListQuery query,
        CancellationToken cancellationToken);

    Task<AdminPropertyListItem?> GetPropertyListItemAsync(long id, CancellationToken cancellationToken);

    Task<PagedResult<LeadListItem>> ListLeadsAsync(LeadListQuery query, CancellationToken cancellationToken);

    Task<LeadDetailResponse?> GetLeadAsync(long id, CancellationToken cancellationToken);

    Task<IReadOnlyList<FollowUpItem>> GetFollowUpsAsync(
        DateTimeOffset fromUtc,
        DateTimeOffset toUtc,
        int? agentId,
        CancellationToken cancellationToken);

    Task<PagedResult<InquiryListItem>> ListInquiriesAsync(
        InquiryListQuery query,
        CancellationToken cancellationToken);

    Task<ReportsResponse> GetReportsAsync(DateTimeOffset nowUtc, CancellationToken cancellationToken);

    Task<IReadOnlyList<AgentOption>> ListAgentsAsync(CancellationToken cancellationToken);

    /// <summary>
    /// The names behind the user ids a history row records. A row stores who made the change as an
    /// id, and an id is not an answer to "who dropped the price", so the screen needs the name.
    /// </summary>
    Task<IReadOnlyDictionary<int, string>> GetUserNamesAsync(
        IReadOnlyCollection<int> userIds,
        CancellationToken cancellationToken);
}
