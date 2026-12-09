using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.ReferenceData;

public sealed record PropertyTypeOption(byte Id, string Code, string LabelAr);

public sealed record LocationOption(int Id, int? ParentId, string Kind, string NameAr, string? NameEn);

public sealed record FinishingOption(string Code, string LabelAr);

public sealed record PriceBounds(decimal? Min, decimal? Max);

public sealed record ReferenceDataResponse(
    IReadOnlyList<PropertyTypeOption> PropertyTypes,
    IReadOnlyList<LocationOption> Locations,
    IReadOnlyList<FinishingOption> Finishing,
    IReadOnlyList<string> Amenities,
    PriceBounds PriceBounds);

public sealed record GetReferenceDataQuery;

public sealed class GetReferenceDataHandler(IReferenceDataReadModel readModel)
    : IUseCaseHandler<GetReferenceDataQuery, ReferenceDataResponse>
{
    public async Task<Result<ReferenceDataResponse>> HandleAsync(
        GetReferenceDataQuery request,
        CancellationToken cancellationToken)
    {
        var data = await readModel.GetPublicAsync(cancellationToken);
        return Result<ReferenceDataResponse>.Success(data);
    }
}
