using Marseilia.Domain.Branches;

namespace Marseilia.Application.Common.Ports;

/// <summary>The published branch directory the contact page renders.</summary>
public interface IBranchRepository
{
    Task<IReadOnlyList<Branch>> GetPublishedAsync(CancellationToken cancellationToken);

    /// <summary>Every row, published or not, for the dashboard.</summary>
    Task<IReadOnlyList<Branch>> ListAllAsync(CancellationToken cancellationToken);

    Task<Branch?> FindAsync(int id, CancellationToken cancellationToken);

    Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken);

    void Add(Branch branch);
}
