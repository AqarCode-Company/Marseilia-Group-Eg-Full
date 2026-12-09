using Delta.Application.Common.Ports;
using Delta.Domain.Crm;
using Microsoft.EntityFrameworkCore;

namespace Delta.Infrastructure.Persistence.Repositories;

public sealed class LeadRepository(DeltaDbContext db) : ILeadRepository
{
    public Task<Lead?> GetForUpdateAsync(long id, CancellationToken cancellationToken) =>
        db.Leads.FirstOrDefaultAsync(l => l.Id == id, cancellationToken);

    public async Task AddAsync(Lead lead, CancellationToken cancellationToken) =>
        await db.Leads.AddAsync(lead, cancellationToken);

    public async Task AddActivityAsync(Activity activity, CancellationToken cancellationToken) =>
        await db.Activities.AddAsync(activity, cancellationToken);
}
