using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Content;

namespace Marseilia.Application.Features.Site.GetSiteBootstrap;

public sealed record SiteIdentityResponse(
    string? TradingNameAr,
    string? TradingNameEn,
    string CityAr,
    string VerificationStatus,
    bool IdentityConfirmed);

public sealed record SiteContactResponse(
    string? PhoneMobile,
    string? PhoneLandline,
    string? WhatsApp,
    string? AddressAr,
    decimal? Latitude,
    decimal? Longitude,
    string? Hours);

public sealed record SiteBrandingResponse(string? LogoUrl, string PrimaryColor, string InkColor);

public sealed record SiteFlagsResponse(bool ShowPrices, bool ShowReviews, bool ShowProjects);

public sealed record SiteSeoResponse(string? SiteName, string DefaultTitleSuffix);

/// <summary>
/// Everything the public shell needs before the first paint. The verification status
/// and the flags are the contract that lets the UI hide or label unconfirmed facts
/// without a deploy, which matters because the identity is still Probable.
/// </summary>
public sealed record SiteBootstrapResponse(
    SiteIdentityResponse Identity,
    SiteContactResponse Contact,
    SiteBrandingResponse Branding,
    SiteFlagsResponse Flags,
    SiteSeoResponse Seo);

public sealed record GetSiteBootstrapQuery;

public sealed class GetSiteBootstrapHandler(ISiteSettingsRepository settings)
    : IUseCaseHandler<GetSiteBootstrapQuery, SiteBootstrapResponse>
{
    private const string CityAr = "المحلة الكبرى";

    public async Task<Result<SiteBootstrapResponse>> HandleAsync(
        GetSiteBootstrapQuery request,
        CancellationToken cancellationToken)
    {
        var rows = await settings.GetAsync(publicOnly: true, cancellationToken);
        var map = rows.ToDictionary(r => r.SettingKey, r => r, StringComparer.OrdinalIgnoreCase);

        string? Value(string key) =>
            map.TryGetValue(key, out var row) ? row.ValueText : null;

        string Status(string key) =>
            map.TryGetValue(key, out var row) ? row.VerificationStatus.ToCode() : "Unverified";

        var response = new SiteBootstrapResponse(
            new SiteIdentityResponse(
                Value(SiteSetting.Keys.TradingNameAr),
                Value(SiteSetting.Keys.TradingNameEn),
                CityAr,
                Status(SiteSetting.Keys.IdentityStatus),
                IsTrue(Value(SiteSetting.Keys.IdentityConfirmed))),
            new SiteContactResponse(
                Value(SiteSetting.Keys.PhoneMobile),
                Value(SiteSetting.Keys.PhoneLandline),
                Value(SiteSetting.Keys.WhatsApp),
                Value(SiteSetting.Keys.AddressAr),
                ToDecimal(Value(SiteSetting.Keys.Latitude)),
                ToDecimal(Value(SiteSetting.Keys.Longitude)),
                Value(SiteSetting.Keys.Hours)),
            new SiteBrandingResponse(LogoUrl: null, PrimaryColor: "#00A549", InkColor: "#1B1C19"),
            new SiteFlagsResponse(
                ShowPrices: IsTrue(Value(SiteSetting.Keys.ShowPrices)),
                ShowReviews: false,
                ShowProjects: IsTrue(Value(SiteSetting.Keys.ShowProjects))),
            new SiteSeoResponse(
                Value(SiteSetting.Keys.SiteName),
                Value(SiteSetting.Keys.SiteTitleSuffix) ?? "| مرسيليا المحلة الكبرى"));

        return Result<SiteBootstrapResponse>.Success(response);
    }

    private static bool IsTrue(string? value) =>
        bool.TryParse(value, out var parsed) && parsed;

    private static decimal? ToDecimal(string? value) =>
        decimal.TryParse(value, System.Globalization.NumberStyles.Number,
            System.Globalization.CultureInfo.InvariantCulture, out var parsed)
            ? parsed
            : null;
}
