using Marseilia.Application.Common;
using Marseilia.Application.Common.Models;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Admin;

public sealed class GetAdminPropertiesHandler(IAdminReadModel readModel)
    : IUseCaseHandler<AdminPropertyListQuery, PagedResult<AdminPropertyListItem>>
{
    public async Task<Result<PagedResult<AdminPropertyListItem>>> HandleAsync(
        AdminPropertyListQuery request,
        CancellationToken cancellationToken)
    {
        var sort = AdminPropertyListQuery.AllowedSorts.Contains(request.Sort) ? request.Sort : "updated";
        var page = await readModel.ListPropertiesAsync(request with { Sort = sort }, cancellationToken);
        return Result<PagedResult<AdminPropertyListItem>>.Success(page);
    }
}

public sealed class GetAdminPropertyHandler(IAdminReadModel readModel)
    : IUseCaseHandler<long, AdminPropertyListItem>
{
    public async Task<Result<AdminPropertyListItem>> HandleAsync(long request, CancellationToken cancellationToken)
    {
        var item = await readModel.GetPropertyListItemAsync(request, cancellationToken);
        return item is null
            ? Result<AdminPropertyListItem>.Failure(Error.NotFound("العقار غير موجود"))
            : Result<AdminPropertyListItem>.Success(item);
    }
}
