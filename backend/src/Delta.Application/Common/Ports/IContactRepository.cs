using Delta.Domain.Crm;

namespace Delta.Application.Common.Ports;

public interface IContactRepository
{
    Task<Contact?> FindByPhoneAsync(string phoneE164, CancellationToken cancellationToken);

    Task<Contact?> GetByIdAsync(long id, CancellationToken cancellationToken);

    Task AddAsync(Contact contact, CancellationToken cancellationToken);
}
