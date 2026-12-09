using Marseilia.Domain.Common;

namespace Marseilia.Domain.Identity;

/// <summary>
/// A staff login. The password hash comes from the framework hasher, but the table
/// shape is ours: no Identity schema, just the columns this office needs.
/// </summary>
public sealed class User : Entity<int>, IAuditableEntity, ISoftDeletable, IHasRowVersion
{
    private readonly List<UserRole> _roles = [];

    private User()
    {
    }

    public string Email { get; set; } = string.Empty;

    public string NormalizedEmail { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string? PhoneE164 { get; set; }

    public bool IsActive { get; set; } = true;

    public Guid SecurityStamp { get; set; } = Guid.NewGuid();

    public int AccessFailedCount { get; set; }

    public DateTimeOffset? LockoutEndUtc { get; set; }

    public DateTimeOffset? LastLoginAtUtc { get; set; }

    public bool MustChangePassword { get; set; }

    public byte[] RowVersion { get; set; } = [];

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }

    public bool IsDeleted { get; set; }

    public DateTimeOffset? DeletedAtUtc { get; set; }

    public int? DeletedByUserId { get; set; }

    public IReadOnlyCollection<UserRole> Roles => _roles;

    public static string Normalize(string email) => email.Trim().ToUpperInvariant();

    /// <summary>
    /// A visitor's own account: no roles are granted here, so it can never carry a staff
    /// permission. The register handler attaches the Customer role, and that role holds none.
    /// </summary>
    public static User CreateCustomer(
        string email,
        string fullName,
        string? phoneE164,
        string passwordHash,
        DateTimeOffset nowUtc) =>
        new()
        {
            Email = email.Trim(),
            NormalizedEmail = Normalize(email),
            FullName = fullName.Trim(),
            PhoneE164 = phoneE164,
            PasswordHash = passwordHash,
            IsActive = true,
            SecurityStamp = Guid.NewGuid(),
            CreatedAtUtc = nowUtc,
            UpdatedAtUtc = nowUtc,
        };

    public bool IsLockedOut(DateTimeOffset nowUtc) => LockoutEndUtc is not null && LockoutEndUtc > nowUtc;

    public void RecordSuccessfulLogin(DateTimeOffset atUtc)
    {
        AccessFailedCount = 0;
        LockoutEndUtc = null;
        LastLoginAtUtc = atUtc;
    }

    public void RecordFailedLogin(DateTimeOffset atUtc, int lockoutAfter, TimeSpan lockoutFor)
    {
        AccessFailedCount++;
        if (AccessFailedCount >= lockoutAfter)
        {
            LockoutEndUtc = atUtc.Add(lockoutFor);
            AccessFailedCount = 0;
        }
    }

    public void RotateSecurityStamp() => SecurityStamp = Guid.NewGuid();
}

public sealed class Role : Entity<int>
{
    public string Code { get; set; } = string.Empty;

    public string NameAr { get; set; } = string.Empty;

    public string? Description { get; set; }

    public bool IsSystem { get; set; } = true;
}

public sealed class Permission : Entity<int>
{
    public string Code { get; set; } = string.Empty;

    public string Module { get; set; } = string.Empty;

    public string NameAr { get; set; } = string.Empty;
}

public sealed class UserRole
{
    public int UserId { get; set; }

    public int RoleId { get; set; }
}

public sealed class RolePermission
{
    public int RoleId { get; set; }

    public int PermissionId { get; set; }
}

/// <summary>
/// A rotating refresh token. Only the SHA-256 hash is stored, so a database dump
/// does not hand anyone a live session.
/// </summary>
public sealed class RefreshToken : Entity<long>
{
    public int UserId { get; set; }

    public string TokenHash { get; set; } = string.Empty;

    public DateTimeOffset ExpiresAtUtc { get; set; }

    public DateTimeOffset CreatedAtUtc { get; set; }

    public string? CreatedByIpHash { get; set; }

    public DateTimeOffset? RevokedAtUtc { get; set; }

    public string? RevokedReason { get; set; }

    public string? ReplacedByTokenHash { get; set; }

    public bool IsActive(DateTimeOffset nowUtc) => RevokedAtUtc is null && ExpiresAtUtc > nowUtc;
}

/// <summary>
/// The staff-facing profile of a user who handles leads. Public listing needs the
/// agent's own written consent, enforced by a check constraint.
/// </summary>
public sealed class Agent : Entity<int>, IAuditableEntity, IHasRowVersion
{
    public int UserId { get; set; }

    public string DisplayNameAr { get; set; } = string.Empty;

    public string? DisplayNameEn { get; set; }

    public string? WhatsAppE164 { get; set; }

    public bool IsPubliclyListed { get; set; }

    public DateTimeOffset? PublicConsentAtUtc { get; set; }

    public bool IsActive { get; set; } = true;

    public byte[] RowVersion { get; set; } = [];

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }
}

/// <summary>
/// The permission codes. One constant plus one seed row adds a permission; the API
/// registers a policy for each one in a loop.
/// </summary>
public static class PermissionCodes
{
    public const string PropertiesRead = "properties.read";
    public const string PropertiesWrite = "properties.write";
    public const string PropertiesPublish = "properties.publish";
    public const string MediaUpload = "media.upload";
    public const string ContactsRead = "contacts.read";
    public const string LeadsRead = "leads.read";
    public const string LeadsWrite = "leads.write";
    public const string LeadsAssign = "leads.assign";
    public const string DealsWrite = "deals.write";
    public const string ReportsRead = "reports.read";
    public const string ExportRun = "export.run";
    public const string UsersManage = "users.manage";
    public const string SettingsManage = "settings.manage";
    public const string AuditRead = "audit.read";

    public static readonly string[] All =
    [
        PropertiesRead, PropertiesWrite, PropertiesPublish, MediaUpload,
        ContactsRead, LeadsRead, LeadsWrite, LeadsAssign, DealsWrite,
        ReportsRead, ExportRun, UsersManage, SettingsManage, AuditRead,
    ];
}

public static class RoleCodes
{
    public const string Owner = "owner";
    public const string Manager = "manager";
    public const string Agent = "agent";
    public const string Assistant = "assistant";
}
