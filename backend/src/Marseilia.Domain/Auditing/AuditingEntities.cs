namespace Marseilia.Domain.Auditing;

/// <summary>
/// One row per changed entity, with a JSON diff of only the changed columns. Written
/// by the SaveChanges interceptor, never by a handler.
/// </summary>
public sealed class AuditLog
{
    public long Id { get; set; }

    public string TableName { get; set; } = string.Empty;

    public string RowId { get; set; } = string.Empty;

    public string Action { get; set; } = string.Empty;

    public int? ChangedByUserId { get; set; }

    public DateTimeOffset ChangedAtUtc { get; set; }

    public string? IpHash { get; set; }

    public string? DiffJson { get; set; }

    public static class Actions
    {
        public const string Insert = "insert";
        public const string Update = "update";
        public const string SoftDelete = "soft_delete";
        public const string Restore = "restore";
        public const string Export = "export";
        public const string Login = "login";
        public const string LoginFailed = "login_failed";
    }
}

/// <summary>
/// A notification that must survive a failed send. v1 uses it for the unassigned
/// lead escalation; phase 5 reuses it for WhatsApp templates.
/// </summary>
public sealed class OutboxMessage
{
    public long Id { get; set; }

    public string Type { get; set; } = string.Empty;

    public string PayloadJson { get; set; } = string.Empty;

    public DateTimeOffset CreatedAtUtc { get; set; }

    public DateTimeOffset? ProcessedAtUtc { get; set; }

    public short Attempts { get; set; }

    public string? LastError { get; set; }
}

/// <summary>
/// Reference codes are handed out here inside a transaction, not from a sequence,
/// so a rolled-back insert does not leave a visible gap that looks like a deleted
/// record to a customer holding a printed flyer.
/// </summary>
public sealed class NumberSequence
{
    public string Name { get; set; } = string.Empty;

    public int NextValue { get; set; }

    public static class Names
    {
        public const string PropertyReference = "property_reference";
        public const string InquiryReference = "inquiry_reference";
    }
}
