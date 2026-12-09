using Delta.Domain.Crm;

namespace Delta.Application.Common.Ports;

public interface ILeadRepository
{
    Task<Lead?> GetForUpdateAsync(long id, CancellationToken cancellationToken);

    Task AddAsync(Lead lead, CancellationToken cancellationToken);

    Task AddActivityAsync(Activity activity, CancellationToken cancellationToken);
}
