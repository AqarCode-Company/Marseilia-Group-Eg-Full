using Marseilia.Domain.Identity;

namespace Marseilia.Application.Common.Ports;

public interface IIdentityRepository
{
    Task<User?> FindByNormalizedEmailAsync(string normalizedEmail, CancellationToken cancellationToken);

    Task<User?> GetByIdAsync(int userId, CancellationToken cancellationToken);

    Task<IReadOnlyList<string>> GetRolesAsync(int userId, CancellationToken cancellationToken);

    Task<IReadOnlyList<string>> GetPermissionsAsync(int userId, CancellationToken cancellationToken);

    Task<int?> GetAgentIdAsync(int userId, CancellationToken cancellationToken);

    Task AddRefreshTokenAsync(RefreshToken token, CancellationToken cancellationToken);

    Task<RefreshToken?> FindRefreshTokenAsync(string tokenHash, CancellationToken cancellationToken);

    Task RevokeAllActiveRefreshTokensAsync(int userId, string reason, DateTimeOffset atUtc, CancellationToken cancellationToken);
}
