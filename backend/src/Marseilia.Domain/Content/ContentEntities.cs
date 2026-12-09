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

    /// <summary>
    /// The language this value is written in. The key stays language-neutral and the locale is
    /// the second half of the row's identity, so an English value sits beside its Arabic
    /// original instead of replacing it.
    /// </summary>
    public string Locale { get; set; } = Locales.Arabic;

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

        // Group and branch facts taken from the research package (company_master_data.csv).
        public const string GroupNameAr = "identity.groupNameAr";
        public const string GroupWebsite = "identity.groupWebsite";

        /// <summary>The address the group actually publishes today; the older key is kept for the
        /// rows that still point at the retired domain.</summary>
        public const string GroupWebsiteLive = "identity.groupWebsiteLive";
        public const string RelationAr = "identity.marseiliaRelation";
        public const string ServicesAr = "identity.servicesAr";
        public const string CategoryAr = "identity.categoryAr";
        public const string LinkedProjectAr = "identity.linkedProjectAr";
        public const string GroupSloganAltAr = "identity.groupSloganAltAr";
        public const string GroupTaglineAr = "identity.groupTaglineAr";
        public const string GroupExperienceAr = "identity.groupExperienceAr";
        public const string GroupFamiliesAr = "identity.groupFamiliesAr";
        public const string GroupProjectsCountAr = "identity.groupProjectsCountAr";
        // The only place the branch qualifier lives. Empty means the brand renders as the
        // trading name alone; the street address stays in contact.addressAr / addressFull.
        public const string BranchNameAr = "identity.branchNameAr";

        public const string PhoneMobileAlt = "contact.phoneMobileAlt";
        public const string PhoneMobileAlt2 = "contact.phoneMobileAlt2";
        public const string PhoneLandlineAlt = "contact.phoneLandlineAlt";
        public const string Hotline = "contact.hotline";
        public const string Email = "contact.email";
        public const string AddressFull = "contact.addressFull";
        public const string PlusCode = "contact.plusCode";

        // Image slots. Empty means "use the branded token surface", not "broken image".
        public const string HeroImageUrl = "media.heroImageUrl";
        public const string HeroImageAlt = "media.heroImageAlt";
        public const string AboutImageUrl = "media.aboutImageUrl";
        public const string OgImageUrl = "media.ogImageUrl";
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
