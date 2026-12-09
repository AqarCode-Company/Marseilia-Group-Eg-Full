using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;

namespace Marseilia.Application.Features.Auth.Refresh;

public sealed record RefreshRequest(string? RawToken);

/// <summary>
/// Rotating refresh with reuse detection. Presenting an already-rotated token revokes
/// the whole family, because that is what a stolen cookie looks like.
/// </summary>
public sealed class RefreshHandler(
    IIdentityRepository identity,
    ITokenService tokens,
    IUnitOfWork unitOfWork,
    IClock clock) : IUseCaseHandler<RefreshRequest, RefreshResponse>
{
    private static readonly TimeSpan RefreshLifetime = TimeSpan.FromDays(30);

    public async Task<Result<RefreshResponse>> HandleAsync(RefreshRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.RawToken))
        {
            return Result<RefreshResponse>.Failure(Error.Unauthenticated());
        }

        var now = clock.UtcNow;
        var hash = tokens.HashRefreshToken(request.RawToken);
        var stored = await identity.FindRefreshTokenAsync(hash, cancellationToken);

        if (stored is null)
        {
            return Result<RefreshResponse>.Failure(Error.Unauthenticated());
        }

        if (!stored.IsActive(now))
        {
            await identity.RevokeAllActiveRefreshTokensAsync(
                stored.UserId, "reuse_detected", now, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return Result<RefreshResponse>.Failure(new Error("token_reuse", "الجلسة انتهت، سجّل الدخول تاني"));
        }

        var user = await identity.GetByIdAsync(stored.UserId, cancellationToken);
        if (user is null || !user.IsActive || user.IsDeleted)
        {
            return Result<RefreshResponse>.Failure(Error.Unauthenticated());
        }

        var roles = await identity.GetRolesAsync(user.Id, cancellationToken);
        var permissions = await identity.GetPermissionsAsync(user.Id, cancellationToken);
        var accessToken = tokens.CreateAccessToken(user, roles, permissions);

        var rotated = tokens.CreateRefreshToken();
        stored.RevokedAtUtc = now;
        stored.RevokedReason = "rotated";
        stored.ReplacedByTokenHash = rotated.TokenHash;

        await identity.AddRefreshTokenAsync(
            new RefreshToken
            {
                UserId = user.Id,
                TokenHash = rotated.TokenHash,
                ExpiresAtUtc = now.Add(RefreshLifetime),
                CreatedAtUtc = now,
            },
            cancellationToken);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<RefreshResponse>.Success(new RefreshResponse(
            accessToken.Token,
            accessToken.ExpiresInSeconds,
            rotated.RawToken,
            now.Add(RefreshLifetime)));
    }
}
