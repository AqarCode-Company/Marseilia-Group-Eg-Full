using Marseilia.Domain.Identity;

namespace Marseilia.Application.Common.Ports;

/// <summary>Hashing is a port so the Application layer never references Identity.</summary>
public interface IPasswordHasher
{
    string Hash(string password);

    bool Verify(string passwordHash, string password);
}

public sealed record AccessToken(string Token, int ExpiresInSeconds);

public sealed record RefreshTokenPair(string RawToken, string TokenHash);

public interface ITokenService
{
    AccessToken CreateAccessToken(User user, IReadOnlyCollection<string> roles, IReadOnlyCollection<string> permissions);

    RefreshTokenPair CreateRefreshToken();

    string HashRefreshToken(string rawToken);
}
