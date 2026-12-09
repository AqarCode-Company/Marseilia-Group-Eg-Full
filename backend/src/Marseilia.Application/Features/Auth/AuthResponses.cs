namespace Marseilia.Application.Features.Auth;

public sealed record AuthUserResponse(
    int Id,
    string FullName,
    string Email,
    IReadOnlyList<string> Roles,
    IReadOnlyList<string> Permissions,
    bool MustChangePassword,
    int? AgentId);

/// <summary>
/// The access token travels in memory in the Angular app. The refresh token is
/// returned once so the controller can put it in an HttpOnly cookie; it is never
/// exposed in a response body.
/// </summary>
public sealed record LoginResponse(
    string AccessToken,
    int ExpiresIn,
    AuthUserResponse User,
    string RefreshTokenRaw,
    DateTimeOffset RefreshTokenExpiresAtUtc);

public sealed record RefreshResponse(string AccessToken, int ExpiresIn, string RefreshTokenRaw, DateTimeOffset RefreshTokenExpiresAtUtc);
