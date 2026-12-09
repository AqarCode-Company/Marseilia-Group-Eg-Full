using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Crm;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class CrmWriteRepository(MarseiliaDbContext db) : ICrmWriteRepository
{
    public Task<Lead?> GetLeadAsync(long id, CancellationToken cancellationToken) =>
        db.Leads.FirstOrDefaultAsync(l => l.Id == id, cancellationToken);

    public Task<CrmTask?> GetTaskAsync(long id, CancellationToken cancellationToken) =>
        db.Tasks.FirstOrDefaultAsync(t => t.Id == id, cancellationToken);

    public Task<Lead?> FindOpenLeadByContactAsync(long contactId, CancellationToken cancellationToken) =>
        db.Leads
            .Where(l => l.ContactId == contactId && l.ClosedAtUtc == null)
            .OrderByDescending(l => l.CreatedAtUtc)
            .FirstOrDefaultAsync(cancellationToken);

    public async Task AddLeadAsync(Lead lead, CancellationToken cancellationToken) =>
        await db.Leads.AddAsync(lead, cancellationToken);

    public async Task AddActivityAsync(Activity activity, CancellationToken cancellationToken) =>
        await db.Activities.AddAsync(activity, cancellationToken);

    public async Task AddTaskAsync(CrmTask task, CancellationToken cancellationToken) =>
        await db.Tasks.AddAsync(task, cancellationToken);

    public async Task AddViewingAsync(Viewing viewing, CancellationToken cancellationToken) =>
        await db.Viewings.AddAsync(viewing, cancellationToken);
}
