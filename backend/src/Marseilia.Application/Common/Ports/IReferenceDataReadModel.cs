using Marseilia.Application.Features.Properties.AmenityOptions;
using Marseilia.Application.Features.ReferenceData;

namespace Marseilia.Application.Common.Ports;

public interface IReferenceDataReadModel
{
    Task<ReferenceDataResponse> GetPublicAsync(CancellationToken cancellationToken);

    /// <summary>The amenities a listing can carry, with the codes the write endpoints accept.</summary>
    Task<IReadOnlyList<AmenityOption>> GetAmenityOptionsAsync(CancellationToken cancellationToken);
}
