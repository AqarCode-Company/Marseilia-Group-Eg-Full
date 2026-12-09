namespace Marseilia.Application.Features.Branches;

/// <summary>
/// One office as the public site needs it. Both languages come back in the same payload because a
/// branch name and a street address are not always translatable one to one, and the client already
/// knows which language the page is in.
/// </summary>
public sealed record BranchResponse(
    int Id,
    string Slug,
    string Kind,
    string NameAr,
    string? NameEn,
    string? AddressAr,
    string? AddressEn,
    string? Phone,
    string? PhoneAlt,
    string? PhoneAlt2,
    string? Fax,
    string? Mobile,
    decimal? Latitude,
    decimal? Longitude,
    string VerificationStatus,
    int SortOrder);

/// <summary>Every published office, corporate and this site's own.</summary>
public sealed record ListBranchesQuery;
