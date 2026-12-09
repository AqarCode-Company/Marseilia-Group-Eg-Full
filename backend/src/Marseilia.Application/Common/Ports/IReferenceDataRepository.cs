namespace Marseilia.Application.Common.Ports;

/// <summary>Write-side lookups for reference rows the office maintains as data.</summary>
public interface IReferenceDataRepository
{
    Task<byte?> GetPropertyTypeIdAsync(string code, CancellationToken cancellationToken);

    Task<IReadOnlyList<byte>> GetAmenityIdsAsync(IReadOnlyCollection<string> codes, CancellationToken cancellationToken);

    Task<short?> GetLeadSourceIdAsync(string code, CancellationToken cancellationToken);
}
