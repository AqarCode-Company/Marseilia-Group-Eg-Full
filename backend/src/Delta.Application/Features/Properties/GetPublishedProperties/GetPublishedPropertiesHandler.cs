using Delta.Application.Common;
using Delta.Application.Common.Models;
using Delta.Application.Common.Ports;
using Delta.Domain.Common;

namespace Delta.Application.Features.Properties.GetPublishedProperties;

/// <summary>
/// The public listing query. An empty result is a 200 with no items, never a 404: the
/// UI turns it into the "request a property" call to action.
/// </summary>
public sealed class GetPublishedPropertiesHandler(IPropertyReadModel readModel)
    : IUseCaseHandler<PropertySearchQuery, PagedResult<PropertySummaryResponse>>
{
    public async Task<Result<PagedResult<PropertySummaryResponse>>> HandleAsync(
        PropertySearchQuery request,
        CancellationToken cancellationToken)
    {
        var results = await readModel.SearchPublishedAsync(request, cancellationToken);
        return Result<PagedResult<PropertySummaryResponse>>.Success(results);
    }
}
