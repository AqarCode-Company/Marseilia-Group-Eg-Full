using Marseilia.Domain.Common;

namespace Marseilia.Domain.Content;

/// <summary>
/// Every visitor-facing value that is still waiting on the owner: the phone, the
/// address, the identity flags. A single row can hide the site's unconfirmed facts
/// without a deploy.
/// </summary>
public sealed class SiteSetting
{
    public string SettingKey { get; set; } = string.Empty;

    public string GroupName { get; set; } = string.Empty;

    public string? ValueText { get; set; }

    public string ValueType { get; set; } = "string";

    public bool IsPublic { get; set; } = true;

    public VerificationStatus VerificationStatus { get; set; } = VerificationStatus.Unverified;

    public string? DescriptionAr { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }

    public static class Keys
    {
        public const string IdentityStatus = "identity.status";
        public const string TradingNameAr = "identity.tradingNameAr";
        public const string TradingNameEn = "identity.tradingNameEn";
        public const string PhoneMobile = "contact.phoneMobile";
        public const string PhoneLandline = "contact.phoneLandline";
        public const string WhatsApp = "contact.whatsapp";
        public const string AddressAr = "contact.addressAr";
        public const string Latitude = "contact.lat";
        public const string Longitude = "contact.lng";
        public const string Hours = "contact.hours";
        public const string IdentityConfirmed = "flags.identityConfirmed";
        public const string ShowPrices = "flags.showPrices";
        public const string ShowProjects = "flags.showProjects";
        public const string SiteName = "seo.siteName";
        public const string SiteTitleSuffix = "seo.titleSuffix";
    }
}

/// <summary>A paragraph the owner edits, such as the about page or the privacy notice.</summary>
public sealed class ContentBlock : Entity<int>
{
    public string BlockKey { get; set; } = string.Empty;

    public string Locale { get; set; } = "ar";

    public string? Title { get; set; }

    public string? BodyHtml { get; set; }

    public bool IsPublished { get; set; }

    public VerificationStatus VerificationStatus { get; set; } = VerificationStatus.Unverified;

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }
}
