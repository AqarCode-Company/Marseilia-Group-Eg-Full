using Marseilia.Application.Common.Ports;
using Microsoft.AspNetCore.Identity;

namespace Marseilia.Infrastructure.Services;

/// <summary>
/// The framework's PBKDF2-HMAC-SHA512 hasher without adopting the Identity schema:
/// a vetted hasher, our table shape.
/// </summary>
public sealed class IdentityPasswordHasher : IPasswordHasher
{
    private readonly PasswordHasher<HashingUser> _inner = new();

    public string Hash(string password) => _inner.HashPassword(HashingUser.Instance, password);

    public bool Verify(string passwordHash, string password) =>
        _inner.VerifyHashedPassword(HashingUser.Instance, passwordHash, password) != PasswordVerificationResult.Failed;

    /// <summary>The hasher only needs a type to key its options on, not a real user.</summary>
    private sealed class HashingUser
    {
        public static readonly HashingUser Instance = new();
    }
}
