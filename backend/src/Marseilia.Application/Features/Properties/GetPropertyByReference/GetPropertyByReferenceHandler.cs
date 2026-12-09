using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Properties.GetPropertyByReference;

/// <summary>
/// Accepts the slug or the reference code, both unique, so a person quoting DL-1042
/// from a flyer reaches the same page as a visitor clicking the site link.
/// </summary>
public sealed class GetPropertyByReferenceHandler(IPropertyReadModel readModel)
    : IUseCaseHandler<string, PropertyDetailResponse>
{
    public async Task<Result<PropertyDetailResponse>> HandleAsync(string request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request))
        {
            return Result<PropertyDetailResponse>.Failure(Error.NotFound("العقار غير موجود"));
        }

        var detail = await readModel.GetPublishedDetailAsync(request.Trim(), cancellationToken);
        return detail is null
            ? Result<PropertyDetailResponse>.Failure(Error.NotFound("العقار غير موجود"))
            : Result<PropertyDetailResponse>.Success(detail);
    }
}
