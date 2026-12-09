using Marseilia.Domain.Branches;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Branches.Admin;

/// <summary>
/// A branch as the dashboard sees it: everything the public page shows, plus the two things only
/// the dashboard cares about - where the row came from and when it was last checked.
/// </summary>
public sealed record BranchAdminResponse(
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
    string? SourceUrl,
    DateTimeOffset? LastVerifiedAtUtc,
    string VerificationStatus,
    bool IsPublished,
    int SortOrder)
{
    public static BranchAdminResponse From(Branch b) => new(
        b.Id, b.Slug, b.Kind, b.NameAr, b.NameEn, b.AddressAr, b.AddressEn,
        b.Phone, b.PhoneAlt, b.PhoneAlt2, b.Fax, b.Mobile, b.Latitude, b.Longitude,
        b.SourceUrl, b.LastVerifiedAtUtc, b.VerificationStatus.ToCode(), b.IsPublished, b.SortOrder);
}

public sealed record ListBranchesAdminQuery;

public sealed record GetBranchQuery(int Id);

/// <summary>
/// A new office. The slug is the public address and cannot change afterwards, so it is chosen once.
/// </summary>
public sealed record CreateBranchRequest(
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
    string? SourceUrl,
    string? VerificationStatus,
    int SortOrder);

public sealed record UpdateBranchRequest(
    int Id,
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
    string? SourceUrl,
    string? VerificationStatus,
    int SortOrder);

/// <summary>Publishing and withdrawing. Withdrawing is always allowed; publishing is guarded.</summary>
public sealed record SetBranchPublishedRequest(int Id, bool Published);
