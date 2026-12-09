using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Properties.AmenityOptions;

/// <summary>
/// One amenity the property form can attach: the code the write endpoints accept and the label a
/// person reads. The public reference data lists amenity labels only, because a visitor filters by
/// label; the dashboard needs the code, so it asks here rather than guessing one from a label.
/// </summary>
public sealed record AmenityOption(string Code, string LabelAr);

public sealed record GetAmenityOptionsQuery;

public sealed class GetAmenityOptionsHandler(IReferenceDataReadModel readModel)
    : IUseCaseHandler<GetAmenityOptionsQuery, IReadOnlyList<AmenityOption>>
{
    public async Task<Result<IReadOnlyList<AmenityOption>>> HandleAsync(
        GetAmenityOptionsQuery request,
        CancellationToken cancellationToken)
    {
        var options = await readModel.GetAmenityOptionsAsync(cancellationToken);
        return Result<IReadOnlyList<AmenityOption>>.Success(options);
    }
}
