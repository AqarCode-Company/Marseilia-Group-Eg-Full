using Marseilia.Application.Features.ReferenceData;

namespace Marseilia.Application.Common.Ports;

public interface IReferenceDataReadModel
{
    Task<ReferenceDataResponse> GetPublicAsync(CancellationToken cancellationToken);
}
