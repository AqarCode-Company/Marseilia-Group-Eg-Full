using Marseilia.Domain.Common;
using Marseilia.Domain.Common.ValueObjects;

namespace Marseilia.Domain.Crm;

/// <summary>
/// A person the office talks to. The normalised phone is the identity: two leads
/// with the same number belong to one contact, and the database enforces it.
/// </summary>
public sealed class Contact : Entity<long>, IAuditableEntity, ISoftDeletable, IHasRowVersion
{
    private Contact()
    {
    }

    public string FullName { get; private set; } = string.Empty;

    public string PhoneRaw { get; private set; } = string.Empty;

    public string PhoneE164 { get; private set; } = string.Empty;

    public string? PhoneAltE164 { get; private set; }

    public string? Email { get; private set; }

    public string? Notes { get; private set; }

    public DateTimeOffset? ConsentAtUtc { get; private set; }

    public string? ConsentVersion { get; private set; }

    public byte[] RowVersion { get; set; } = [];

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }

    public bool IsDeleted { get; set; }

    public DateTimeOffset? DeletedAtUtc { get; set; }

    public int? DeletedByUserId { get; set; }

    public static Contact Create(
        string fullName,
        string phoneRaw,
        PhoneNumber phone,
        string? email,
        DateTimeOffset atUtc,
        int? byUserId,
        DateTimeOffset? consentAtUtc = null,
        string? consentVersion = null) => new()
    {
        FullName = fullName.Trim(),
        PhoneRaw = phoneRaw,
        PhoneE164 = phone.E164,
        Email = email,
        ConsentAtUtc = consentAtUtc,
        ConsentVersion = consentVersion,
        CreatedAtUtc = atUtc,
        UpdatedAtUtc = atUtc,
        CreatedByUserId = byUserId,
        UpdatedByUserId = byUserId,
    };

    public void UpdateDetails(string fullName, string? email, string? notes, DateTimeOffset atUtc, int? byUserId)
    {
        FullName = fullName.Trim();
        Email = email;
        Notes = notes;
        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
    }

    public void RecordConsent(DateTimeOffset atUtc, string version)
    {
        ConsentAtUtc = atUtc;
        ConsentVersion = version;
    }
}
