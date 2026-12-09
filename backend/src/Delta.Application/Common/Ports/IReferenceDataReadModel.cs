using Delta.Application.Features.ReferenceData;

namespace Delta.Application.Common.Ports;

public interface IReferenceDataReadModel
{
    Task<ReferenceDataResponse> GetPublicAsync(CancellationToken cancellationToken);
}
