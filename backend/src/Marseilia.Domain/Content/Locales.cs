namespace Marseilia.Domain.Content;

/// <summary>
/// The two languages the site serves. Arabic is the source of truth: every key and every
/// block has an Arabic row, and an English row only exists once a person has written it.
/// A reader asks for a language and falls back to Arabic when the row is missing or blank,
/// so a half-translated site never shows an empty heading.
/// </summary>
public static class Locales
{
    public const string Arabic = "ar";

    public const string English = "en";

    public static string Normalize(string? value) =>
        string.Equals(value, English, StringComparison.OrdinalIgnoreCase) ? English : Arabic;

    public static bool IsRightToLeft(string locale) => Normalize(locale) == Arabic;
}
