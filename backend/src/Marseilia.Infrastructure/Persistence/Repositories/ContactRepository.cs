using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Crm;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class ContactRepository(MarseiliaDbContext db) : IContactRepository
{
    public Task<Contact?> FindByPhoneAsync(string phoneE164, CancellationToken cancellationToken) =>
        db.Contacts.FirstOrDefaultAsync(c => c.PhoneE164 == phoneE164, cancellationToken);

    public Task<Contact?> GetByIdAsync(long id, CancellationToken cancellationToken) =>
        db.Contacts.FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

    public async Task AddAsync(Contact contact, CancellationToken cancellationToken) =>
        await db.Contacts.AddAsync(contact, cancellationToken);
}
