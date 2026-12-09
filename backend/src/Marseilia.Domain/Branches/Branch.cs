using Marseilia.Domain.Common;

namespace Marseilia.Domain.Branches;

/// <summary>
/// One office the group publishes on its own contact page, or the office this site belongs to.
///
/// A branch is not a setting. The office this site belongs to keeps its phone, address and hours in
/// the <c>contact.*</c> settings, and the group's corporate offices are rows here. The two were
/// being served from the same paragraph of copy, which is how a corporate switchboard ends up
/// printed as the number a customer should call.
///
/// Only what the group publishes is stored: Jeddah has map coordinates and no address or telephone,
/// so those columns stay null rather than being filled with something plausible.
/// </summary>
public sealed class Branch
{
    public int Id { get; set; }

    /// <summary>Stable, readable identity for the row, used by the public endpoint and by tests.</summary>
    public string Slug { get; set; } = string.Empty;

    /// <summary>Either <see cref="BranchKinds.Corporate"/> or <see cref="BranchKinds.OwnOffice"/>.</summary>
    public string Kind { get; set; } = BranchKinds.Corporate;

    public string NameAr { get; set; } = string.Empty;

    public string? NameEn { get; set; }

    public string? AddressAr { get; set; }

    public string? AddressEn { get; set; }

    /// <summary>The first published number, kept as published: leading zeros are part of it.</summary>
    public string? Phone { get; set; }

    public string? PhoneAlt { get; set; }

    public string? PhoneAlt2 { get; set; }

    public string? Fax { get; set; }

    public string? Mobile { get; set; }

    /// <summary>Published map coordinates, when the group publishes them. Null means none.</summary>
    public decimal? Latitude { get; set; }

    public decimal? Longitude { get; set; }

    /// <summary>The page this row was read from, so the next audit does not have to guess.</summary>
    public string? SourceUrl { get; set; }

    /// <summary>When a person last checked the row against the source. Null means never.</summary>
    public DateTimeOffset? LastVerifiedAtUtc { get; set; }

    public VerificationStatus VerificationStatus { get; set; } = VerificationStatus.Unverified;

    public int SortOrder { get; set; }

    public bool IsPublished { get; set; } = true;

    public DateTimeOffset CreatedAtUtc { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }
}

public static class BranchKinds
{
    /// <summary>An office the group publishes on its contact page.</summary>
    public const string Corporate = "corporate";

    /// <summary>The office this site belongs to; its details live in the contact.* settings.</summary>
    public const string OwnOffice = "own_office";
}
