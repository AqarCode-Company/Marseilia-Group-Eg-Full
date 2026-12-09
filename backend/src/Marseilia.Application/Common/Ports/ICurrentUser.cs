namespace Marseilia.Application.Common.Ports;

/// <summary>
/// Who is making the request. Handlers never touch HttpContext; they ask this.
/// </summary>
public interface ICurrentUser
{
    int? UserId { get; }

    int? AgentId { get; }

    string? Email { get; }

    IReadOnlySet<string> Permissions { get; }

    string? IpHash { get; }

    string? CorrelationId { get; }

    bool IsAuthenticated { get; }

    bool Can(string permission);
}
