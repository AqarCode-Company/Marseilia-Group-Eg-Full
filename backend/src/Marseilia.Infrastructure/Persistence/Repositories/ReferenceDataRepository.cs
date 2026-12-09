using Marseilia.Application.Common.Ports;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class ReferenceDataRepository(MarseiliaDbContext db) : IReferenceDataRepository
{
    public Task<byte?> GetPropertyTypeIdAsync(string code, CancellationToken cancellationToken) =>
        db.PropertyTypes
            .Where(t => t.Code == code && t.IsActive)
            .Select(t => (byte?)t.Id)
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<byte>> GetAmenityIdsAsync(
        IReadOnlyCollection<string> codes,
        CancellationToken cancellationToken)
    {
        if (codes.Count == 0)
        {
            return [];
        }

        var wanted = codes.ToArray();
        return await db.Amenities
            .Where(a => wanted.Contains(a.Code) && a.IsActive)
            .Select(a => a.Id)
            .ToListAsync(cancellationToken);
    }

    public Task<short?> GetLeadSourceIdAsync(string code, CancellationToken cancellationToken) =>
        db.LeadSources
            .Where(s => s.Code == code && s.IsActive)
            .Select(s => (short?)s.Id)
            .FirstOrDefaultAsync(cancellationToken);
}
