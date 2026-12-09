using System.Text;
using Marseilia.Application.Common.Ports;

namespace Marseilia.Infrastructure.Services;

/// <summary>
/// Folds the differences that make Arabic search miss: alef forms to ا, ى to ي,
/// ة to ه, and removes diacritics and tatweel. The same function runs when text is
/// written and when it is searched, so the two always agree.
/// </summary>
public sealed class ArabicNormalizer : IArabicNormalizer
{
    private static readonly char[] Diacritics =
    [
        '\u064B', '\u064C', '\u064D', '\u064E', '\u064F', '\u0650', '\u0651',
        '\u0652', '\u0653', '\u0654', '\u0655', '\u0656', '\u0657', '\u0658',
        '\u0670', '\u0640',
    ];

    public string Normalize(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return string.Empty;
        }

        var builder = new StringBuilder(text.Length);

        foreach (var character in text)
        {
            if (Array.IndexOf(Diacritics, character) >= 0)
            {
                continue;
            }

            var mapped = character switch
            {
                '\u0622' or '\u0623' or '\u0625' or '\u0671' => '\u0627',
                '\u0649' => '\u064A',
                '\u0629' => '\u0647',
                '\u0624' => '\u0648',
                '\u0626' => '\u064A',
                _ => character,
            };

            if (char.IsWhiteSpace(mapped))
            {
                if (builder.Length > 0 && builder[^1] != ' ')
                {
                    builder.Append(' ');
                }

                continue;
            }

            builder.Append(mapped);
        }

        return builder.ToString().Trim().ToLowerInvariant();
    }
}
