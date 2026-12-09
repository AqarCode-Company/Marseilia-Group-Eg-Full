using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class IdentityRepository(MarseiliaDbContext db) : IIdentityRepository
{
    public Task<User?> FindByNormalizedEmailAsync(string normalizedEmail, CancellationToken cancellationToken) =>
        db.Users.FirstOrDefaultAsync(u => u.NormalizedEmail == normalizedEmail, cancellationToken);

    public Task<User?> GetByIdAsync(int userId, CancellationToken cancellationToken) =>
        db.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

    public async Task<IReadOnlyList<string>> GetRolesAsync(int userId, CancellationToken cancellationToken) =>
        await (from userRole in db.UserRoles
               join role in db.Roles on userRole.RoleId equals role.Id
               where userRole.UserId == userId
               select role.Code).ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<string>> GetPermissionsAsync(int userId, CancellationToken cancellationToken) =>
        await (from userRole in db.UserRoles
               join rolePermission in db.RolePermissions on userRole.RoleId equals rolePermission.RoleId
               join permission in db.Permissions on rolePermission.PermissionId equals permission.Id
               where userRole.UserId == userId
               select permission.Code).Distinct().ToListAsync(cancellationToken);

    public Task<int?> GetAgentIdAsync(int userId, CancellationToken cancellationToken) =>
        db.Agents.Where(a => a.UserId == userId && a.IsActive).Select(a => (int?)a.Id).FirstOrDefaultAsync(cancellationToken);

    public async Task AddRefreshTokenAsync(RefreshToken token, CancellationToken cancellationToken) =>
        await db.RefreshTokens.AddAsync(token, cancellationToken);

    public Task<RefreshToken?> FindRefreshTokenAsync(string tokenHash, CancellationToken cancellationToken) =>
        db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken);

    public Task RevokeAllActiveRefreshTokensAsync(
        int userId,
        string reason,
        DateTimeOffset atUtc,
        CancellationToken cancellationToken) =>
        db.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAtUtc == null && t.ExpiresAtUtc > atUtc)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(t => t.RevokedAtUtc, atUtc)
                    .SetProperty(t => t.RevokedReason, reason),
                cancellationToken);
}
