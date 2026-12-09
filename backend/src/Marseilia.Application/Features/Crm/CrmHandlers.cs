using Marseilia.Application.Common;
using Marseilia.Application.Common.Models;
using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Admin;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Crm;

public sealed record FollowUpsQuery(DateTimeOffset FromUtc, DateTimeOffset ToUtc, int? AgentId);

public sealed record ReportsQuery;

public sealed class GetLeadsHandler(IAdminReadModel readModel)
    : IUseCaseHandler<LeadListQuery, PagedResult<LeadListItem>>
{
    public async Task<Result<PagedResult<LeadListItem>>> HandleAsync(LeadListQuery request, CancellationToken cancellationToken)
    {
        var sort = LeadListQuery.AllowedSorts.Contains(request.Sort) ? request.Sort : "newest";
        return Result<PagedResult<LeadListItem>>.Success(
            await readModel.ListLeadsAsync(request with { Sort = sort }, cancellationToken));
    }
}

public sealed class GetLeadDetailHandler(IAdminReadModel readModel)
    : IUseCaseHandler<long, LeadDetailResponse>
{
    public async Task<Result<LeadDetailResponse>> HandleAsync(long request, CancellationToken cancellationToken)
    {
        var lead = await readModel.GetLeadAsync(request, cancellationToken);
        return lead is null
            ? Result<LeadDetailResponse>.Failure(Error.NotFound("الطلب غير موجود"))
            : Result<LeadDetailResponse>.Success(lead);
    }
}

public sealed class GetFollowUpsHandler(IAdminReadModel readModel)
    : IUseCaseHandler<FollowUpsQuery, IReadOnlyList<FollowUpItem>>
{
    public async Task<Result<IReadOnlyList<FollowUpItem>>> HandleAsync(FollowUpsQuery request, CancellationToken cancellationToken) =>
        Result<IReadOnlyList<FollowUpItem>>.Success(
            await readModel.GetFollowUpsAsync(request.FromUtc, request.ToUtc, request.AgentId, cancellationToken));
}

public sealed class GetInquiriesHandler(IAdminReadModel readModel)
    : IUseCaseHandler<InquiryListQuery, PagedResult<InquiryListItem>>
{
    public async Task<Result<PagedResult<InquiryListItem>>> HandleAsync(InquiryListQuery request, CancellationToken cancellationToken) =>
        Result<PagedResult<InquiryListItem>>.Success(await readModel.ListInquiriesAsync(request, cancellationToken));
}

public sealed class GetAgentsHandler(IAdminReadModel readModel)
    : IUseCaseHandler<bool, IReadOnlyList<AgentOption>>
{
    public async Task<Result<IReadOnlyList<AgentOption>>> HandleAsync(bool request, CancellationToken cancellationToken)
    {
        var agents = await readModel.ListAgentsAsync(cancellationToken);
        return Result<IReadOnlyList<AgentOption>>.Success(agents);
    }
}

public sealed class GetReportsHandler(IAdminReadModel readModel, IClock clock)
    : IUseCaseHandler<ReportsQuery, ReportsResponse>
{
    public async Task<Result<ReportsResponse>> HandleAsync(ReportsQuery request, CancellationToken cancellationToken) =>
        Result<ReportsResponse>.Success(await readModel.GetReportsAsync(clock.UtcNow, cancellationToken));
}
