using System.Text.RegularExpressions;
using Marseilia.Domain.Common;

namespace Marseilia.Domain.Common.ValueObjects;

/// <summary>
/// An Egyptian phone number normalised to E.164 (+20...). The phone is the identity
/// of a contact, so the same person typing 01066675512 and +201066675512 must land
/// on one row. Mobiles are 010/011/012/015 plus 8 digits; landlines keep their area
/// code (2 for Cairo, 3 for Alexandria, 40 and up for the Marseilia).
/// </summary>
public sealed partial record PhoneNumber
{
    private PhoneNumber(string e164) => E164 = e164;

    public string E164 { get; }

    public bool IsMobile => E164.StartsWith("+201", StringComparison.Ordinal);

    public static Result<PhoneNumber> Create(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return Result<PhoneNumber>.Failure(Error.Validation("phone", "اكتب رقم موبايل صحيح يبدأ بـ 01"));
        }

        var digits = NonDigits().Replace(raw, string.Empty);

        if (digits.StartsWith("0020", StringComparison.Ordinal))
        {
            digits = digits[4..];
        }
        else if (digits.StartsWith("20", StringComparison.Ordinal) && digits.Length is 12 or 11)
        {
            digits = digits[2..];
        }
        else if (digits.StartsWith('0'))
        {
            digits = digits[1..];
        }

        if (MobilePattern().IsMatch(digits))
        {
            return Result<PhoneNumber>.Success(new PhoneNumber("+20" + digits));
        }

        if (LandlinePattern().IsMatch(digits))
        {
            return Result<PhoneNumber>.Success(new PhoneNumber("+20" + digits));
        }

        return Result<PhoneNumber>.Failure(Error.Validation("phone", "اكتب رقم موبايل صحيح يبدأ بـ 01"));
    }

    /// <summary>What the office says out loud: 01066675512, not +201066675512.</summary>
    public string ToLocalDisplay() => IsMobile ? "0" + E164[3..] : "0" + E164[3..];

    public override string ToString() => E164;

    [GeneratedRegex(@"\D", RegexOptions.CultureInvariant)]
    private static partial Regex NonDigits();

    [GeneratedRegex(@"^1[0125][0-9]{8}$", RegexOptions.CultureInvariant)]
    private static partial Regex MobilePattern();

    [GeneratedRegex(@"^[2-9][0-9]{7,8}$", RegexOptions.CultureInvariant)]
    private static partial Regex LandlinePattern();
}
