using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Marseilia.Application.Common.Ports;
using Microsoft.IdentityModel.JsonWebTokens;

namespace Marseilia.Api.Auth;

/// <summary>
/// The only place HttpContext is read for identity. Handlers receive this, never
/// IHttpContextAccessor, which keeps them testable and keeps ASP.NET out of Application.
/// </summary>
public sealed class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private readonly HttpContext? _context = accessor.HttpContext;

    public int? UserId =>
        int.TryParse(_context?.User.FindFirstValue(JwtRegisteredClaimNames.Sub), out var id) ? id : null;

    public int? AgentId =>
        int.TryParse(_context?.User.FindFirstValue("agent"), out var id) ? id : null;

    public string? Email => _context?.User.FindFirstValue("email");

    public IReadOnlySet<string> Permissions =>
        _context?.User.FindAll("perm").Select(c => c.Value).ToHashSet(StringComparer.Ordinal) ?? [];

    public string? IpHash
    {
        get
        {
            var ip = _context?.Connection.RemoteIpAddress?.ToString();
            return string.IsNullOrEmpty(ip)
                ? null
                : Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(ip))).ToLowerInvariant();
        }
    }

    public string? CorrelationId => _context?.TraceIdentifier;

    public bool IsAuthenticated => _context?.User.Identity?.IsAuthenticated ?? false;

    public bool Can(string permission) => Permissions.Contains(permission);
}
