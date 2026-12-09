using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;

namespace Marseilia.Application.Features.Auth.Login;

public sealed record LoginRequest(string? Email, string? Password);

/// <summary>
/// Email plus password, with a lockout after ten failures. A wrong password and an
/// unknown email return the same 401: confirming an email exists is a leak.
/// </summary>
public sealed class LoginHandler(
    IIdentityRepository identity,
    IPasswordHasher passwordHasher,
    ITokenService tokens,
    IUnitOfWork unitOfWork,
    IClock clock) : IUseCaseHandler<LoginRequest, LoginResponse>
{
    private const int LockoutAfter = 10;
    private static readonly TimeSpan LockoutFor = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan RefreshLifetime = TimeSpan.FromDays(30);
    private const string InvalidCredentials = "الإيميل أو كلمة السر غير صحيحة";

    public async Task<Result<LoginResponse>> HandleAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var now = clock.UtcNow;
        var user = await identity.FindByNormalizedEmailAsync(User.Normalize(request.Email ?? string.Empty), cancellationToken);

        if (user is null || !user.IsActive || user.IsDeleted)
        {
            return Result<LoginResponse>.Failure(Error.Unauthenticated());
        }

        if (user.IsLockedOut(now))
        {
            return Result<LoginResponse>.Failure(new Error("locked", "الحساب مقفول مؤقتًا، جرّب بعد شوية"));
        }

        if (!passwordHasher.Verify(user.PasswordHash, request.Password ?? string.Empty))
        {
            user.RecordFailedLogin(now, LockoutAfter, LockoutFor);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return Result<LoginResponse>.Failure(new Error("invalid_credentials", InvalidCredentials));
        }

        user.RecordSuccessfulLogin(now);

        var roles = await identity.GetRolesAsync(user.Id, cancellationToken);
        var permissions = await identity.GetPermissionsAsync(user.Id, cancellationToken);
        var agentId = await identity.GetAgentIdAsync(user.Id, cancellationToken);

        var accessToken = tokens.CreateAccessToken(user, roles, permissions);
        var refresh = tokens.CreateRefreshToken();

        await identity.AddRefreshTokenAsync(
            new RefreshToken
            {
                UserId = user.Id,
                TokenHash = refresh.TokenHash,
                ExpiresAtUtc = now.Add(RefreshLifetime),
                CreatedAtUtc = now,
            },
            cancellationToken);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<LoginResponse>.Success(new LoginResponse(
            accessToken.Token,
            accessToken.ExpiresInSeconds,
            new AuthUserResponse(user.Id, user.FullName, user.Email, roles, permissions, user.MustChangePassword, agentId),
            refresh.RawToken,
            now.Add(RefreshLifetime)));
    }
}
