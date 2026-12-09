using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Content;

namespace Marseilia.Application.Features.Site.GetSiteBootstrap;

public sealed record SiteIdentityResponse(
    string? TradingNameAr,
    string? TradingNameEn,
    string? GroupNameAr,
    string? GroupWebsite,
    string? RelationAr,
    string? ServicesAr,
    string? CategoryAr,
    string? LinkedProjectAr,
    string? GroupSloganAltAr,
    string? GroupExperienceAr,
    string? GroupFamiliesAr,
    string? GroupProjectsCountAr,
    string? GroupTaglineAr,
    string? BranchNameAr,
    string CityAr,
    string VerificationStatus,
    bool IdentityConfirmed);

public sealed record SiteContactResponse(
    string? PhoneMobile,
    string? PhoneMobileAlt,
    string? PhoneMobileAlt2,
    string? PhoneLandline,
    string? PhoneLandlineAlt,
    string? Hotline,
    string? WhatsApp,
    string? Email,
    string? AddressAr,
    string? AddressFull,
    string? PlusCode,
    decimal? Latitude,
    decimal? Longitude,
    string? Hours);

/// <summary>
/// The image slots. A null url means the site draws its branded surface instead, so an
/// empty slot never reaches a visitor as a grey box.
/// </summary>
public sealed record SiteMediaResponse(
    string? HeroImageUrl,
    string? HeroImageAlt,
    string? AboutImageUrl,
    string? OgImageUrl);

public sealed record SiteBrandingResponse(
    string? LogoUrl,
    string PrimaryColor,
    string AccentColor,
    string InkColor,
    string SurfaceColor);

public sealed record SiteFlagsResponse(bool ShowPrices, bool ShowReviews, bool ShowProjects);

public sealed record SiteSeoResponse(string? SiteName, string DefaultTitleSuffix);

public sealed record SiteContentBlockResponse(string Key, string? Title, string? BodyHtml);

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
    SiteSeoResponse Seo,
    SiteMediaResponse Media,
    IReadOnlyList<SiteContentBlockResponse> Content,
    IReadOnlyList<string> AvailableLocales);

/// <summary>
/// The language the shell is being rendered in. Arabic when nothing is asked for, and the
/// handler falls back to Arabic for any single value the other language has not been given.
/// </summary>
public sealed record GetSiteBootstrapQuery(string Locale = Locales.Arabic);

public sealed class GetSiteBootstrapHandler(
    ISiteSettingsRepository settings,
    ISiteContentRepository content)
    : IUseCaseHandler<GetSiteBootstrapQuery, SiteBootstrapResponse>
{
    private const string CityAr = "المحلة الكبرى";

    public async Task<Result<SiteBootstrapResponse>> HandleAsync(
        GetSiteBootstrapQuery request,
        CancellationToken cancellationToken)
    {
        var locale = Locales.Normalize(request.Locale);
        var rows = await settings.GetAsync(publicOnly: true, cancellationToken);
        var map = rows
            .GroupBy(r => r.SettingKey, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => Resolve(g, locale), StringComparer.OrdinalIgnoreCase);

        string? Value(string key) =>
            map.TryGetValue(key, out var row) ? row.ValueText : null;

        string Status(string key) =>
            map.TryGetValue(key, out var row) ? row.VerificationStatus.ToCode() : "Unverified";

        // One entry per block key in the language asked for, falling back to the Arabic block so a
        // page never renders a heading with nothing under it.
        var blockRows = (await content.GetPublishedAsync(cancellationToken)).ToList();
        var blocks = blockRows
            .GroupBy(b => b.BlockKey, StringComparer.OrdinalIgnoreCase)
            .Select(g => ResolveBlock(g, locale))
            .OrderBy(b => b.BlockKey, StringComparer.Ordinal)
            .ToList();

        // A language is only offered when the database actually holds something in it. The switch
        // stays hidden rather than shown, because an English page built entirely of Arabic
        // fallbacks reads worse than an Arabic page.
        var availableLocales = new List<string> { Locales.Arabic };
        var englishExists =
            rows.Any(r => r.Locale == Locales.English && !string.IsNullOrWhiteSpace(r.ValueText))
            || blockRows.Any(b => b.Locale == Locales.English
                                  && (!string.IsNullOrWhiteSpace(b.Title) || !string.IsNullOrWhiteSpace(b.BodyHtml)));
        if (englishExists)
        {
            availableLocales.Add(Locales.English);
        }

        var response = new SiteBootstrapResponse(
            new SiteIdentityResponse(
                Value(SiteSetting.Keys.TradingNameAr),
                Value(SiteSetting.Keys.TradingNameEn),
                Value(SiteSetting.Keys.GroupNameAr),
                Value(SiteSetting.Keys.GroupWebsiteLive) ?? Value(SiteSetting.Keys.GroupWebsite),
                Value(SiteSetting.Keys.RelationAr),
                Value(SiteSetting.Keys.ServicesAr),
                Value(SiteSetting.Keys.CategoryAr),
                Value(SiteSetting.Keys.LinkedProjectAr),
                Value(SiteSetting.Keys.GroupSloganAltAr),
                Value(SiteSetting.Keys.GroupExperienceAr),
                Value(SiteSetting.Keys.GroupFamiliesAr),
                Value(SiteSetting.Keys.GroupProjectsCountAr),
                Value(SiteSetting.Keys.GroupTaglineAr),
                Value(SiteSetting.Keys.BranchNameAr),
                CityAr,
                Status(SiteSetting.Keys.IdentityStatus),
                IsTrue(Value(SiteSetting.Keys.IdentityConfirmed))),
            new SiteContactResponse(
                Value(SiteSetting.Keys.PhoneMobile),
                Value(SiteSetting.Keys.PhoneMobileAlt),
                Value(SiteSetting.Keys.PhoneMobileAlt2),
                Value(SiteSetting.Keys.PhoneLandline),
                Value(SiteSetting.Keys.PhoneLandlineAlt),
                Value(SiteSetting.Keys.Hotline),
                Value(SiteSetting.Keys.WhatsApp),
                Value(SiteSetting.Keys.Email),
                Value(SiteSetting.Keys.AddressAr),
                Value(SiteSetting.Keys.AddressFull),
                Value(SiteSetting.Keys.PlusCode),
                ToDecimal(Value(SiteSetting.Keys.Latitude)),
                ToDecimal(Value(SiteSetting.Keys.Longitude)),
                Value(SiteSetting.Keys.Hours)),
            new SiteBrandingResponse(
                LogoUrl: null,
                PrimaryColor: "#3D3832",
                AccentColor: "#CF9C54",
                InkColor: "#2B2723",
                SurfaceColor: "#FAF8F5"),
            new SiteFlagsResponse(
                ShowPrices: IsTrue(Value(SiteSetting.Keys.ShowPrices)),
                ShowReviews: false,
                ShowProjects: IsTrue(Value(SiteSetting.Keys.ShowProjects))),
            new SiteSeoResponse(
                Value(SiteSetting.Keys.SiteName),
                Value(SiteSetting.Keys.SiteTitleSuffix) ?? "| مرسيليا"),
            new SiteMediaResponse(
                Empty(Value(SiteSetting.Keys.HeroImageUrl)),
                Empty(Value(SiteSetting.Keys.HeroImageAlt)),
                Empty(Value(SiteSetting.Keys.AboutImageUrl)),
                Empty(Value(SiteSetting.Keys.OgImageUrl))),
            blocks.Select(b => new SiteContentBlockResponse(b.BlockKey, b.Title, b.BodyHtml)).ToList(),
            availableLocales);

        return Result<SiteBootstrapResponse>.Success(response);
    }

    /// <summary>
    /// The row for this key in the requested language, or the Arabic one when that language has no
    /// row, and the Arabic row itself when it is blank.
    /// </summary>
    private static SiteSetting Resolve(IEnumerable<SiteSetting> rows, string locale) =>
        rows.FirstOrDefault(r => r.Locale == locale && !string.IsNullOrWhiteSpace(r.ValueText))
        ?? rows.FirstOrDefault(r => r.Locale == Locales.Arabic)
        ?? rows.First();

    private static ContentBlock ResolveBlock(IEnumerable<ContentBlock> rows, string locale) =>
        rows.FirstOrDefault(r => r.Locale == locale
                                 && (!string.IsNullOrWhiteSpace(r.Title) || !string.IsNullOrWhiteSpace(r.BodyHtml)))
        ?? rows.FirstOrDefault(r => r.Locale == Locales.Arabic)
        ?? rows.First();

    private static bool IsTrue(string? value) =>
        bool.TryParse(value, out var parsed) && parsed;

    private static string? Empty(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value;

    private static decimal? ToDecimal(string? value) =>
        decimal.TryParse(value, System.Globalization.NumberStyles.Number,
            System.Globalization.CultureInfo.InvariantCulture, out var parsed)
            ? parsed
            : null;
}
