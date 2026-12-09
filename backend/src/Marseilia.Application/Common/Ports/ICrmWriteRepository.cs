using Marseilia.Domain.Crm;

namespace Marseilia.Application.Common.Ports;

/// <summary>
/// Write-side CRM access. Reads go through <see cref="IAdminReadModel"/>; this port only
/// loads aggregates for a decision and stages new rows.
/// </summary>
public interface ICrmWriteRepository
{
    Task<Lead?> GetLeadAsync(long id, CancellationToken cancellationToken);

    Task<CrmTask?> GetTaskAsync(long id, CancellationToken cancellationToken);

    Task<Lead?> FindOpenLeadByContactAsync(long contactId, CancellationToken cancellationToken);

    Task AddLeadAsync(Lead lead, CancellationToken cancellationToken);

    Task AddActivityAsync(Activity activity, CancellationToken cancellationToken);

    Task AddTaskAsync(CrmTask task, CancellationToken cancellationToken);

    Task AddViewingAsync(Viewing viewing, CancellationToken cancellationToken);
}
