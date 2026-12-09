using System.Globalization;
using System.Text;

namespace Marseilia.Application.Common;

/// <summary>
/// Listing slugs stay ASCII even though the content is Arabic: an Arabic URL breaks
/// when it is pasted through WhatsApp or printed on a flyer, and the reference code
/// is what the office quotes anyway. Shape: dl-1042-apartment-3-bedrooms-el-mahalla.
/// </summary>
public static class SlugBuilder
{
    public static string Build(string referenceCode, string propertyTypeCode, int? bedrooms, string? locationNameEn)
    {
        var parts = new List<string> { referenceCode.ToLowerInvariant() };

        if (!string.IsNullOrWhiteSpace(propertyTypeCode))
        {
            parts.Add(Fold(propertyTypeCode));
        }

        if (bedrooms is > 0)
        {
            parts.Add($"{bedrooms}-bedrooms");
        }

        if (!string.IsNullOrWhiteSpace(locationNameEn))
        {
            parts.Add(Fold(locationNameEn));
        }

        var slug = string.Join('-', parts.Where(p => !string.IsNullOrWhiteSpace(p)));
        return slug.Length <= 200 ? slug : slug[..200].TrimEnd('-');
    }

    public static string WithSuffix(string slug, int suffix)
    {
        var candidate = $"{slug}-{suffix}";
        return candidate.Length <= 200 ? candidate : candidate[..200].TrimEnd('-');
    }

    private static string Fold(string value)
    {
        var decomposed = value.Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(decomposed.Length);

        foreach (var character in decomposed)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(character);
            if (category == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            if (char.IsLetterOrDigit(character))
            {
                builder.Append(char.ToLowerInvariant(character));
            }
            else if (char.IsWhiteSpace(character) || character is '-' or '_')
            {
                builder.Append('-');
            }
        }

        var folded = builder.ToString();
        while (folded.Contains("--", StringComparison.Ordinal))
        {
            folded = folded.Replace("--", "-", StringComparison.Ordinal);
        }

        return folded.Trim('-');
    }
}
