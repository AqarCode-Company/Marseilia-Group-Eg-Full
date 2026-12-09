using Marseilia.Domain.Branches;

namespace Marseilia.Application.Common.Ports;

/// <summary>The published branch directory the contact page renders.</summary>
public interface IBranchRepository
{
    Task<IReadOnlyList<Branch>> GetPublishedAsync(CancellationToken cancellationToken);
}
