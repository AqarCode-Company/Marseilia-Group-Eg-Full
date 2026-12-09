using System.Text.RegularExpressions;
using Marseilia.Domain.Common;

namespace Marseilia.Domain.Common.ValueObjects;

/// <summary>
/// The code a person quotes on the phone or reads off a printed flyer (DL-1042).
/// It never changes for a listing: reopening a sold unit creates a new reference.
/// </summary>
public sealed partial record ReferenceCode
{
    private ReferenceCode(string value) => Value = value;

    public string Value { get; }

    public static Result<ReferenceCode> Create(string? value)
    {
        if (string.IsNullOrWhiteSpace(value) || !Pattern().IsMatch(value.Trim().ToUpperInvariant()))
        {
            return Result<ReferenceCode>.Failure(
                Error.Validation("referenceCode", "كود العقار لازم يكون بالشكل DL-1042"));
        }

        return Result<ReferenceCode>.Success(new ReferenceCode(value.Trim().ToUpperInvariant()));
    }

    public override string ToString() => Value;

    [GeneratedRegex(@"^DL-[0-9]{3,6}$", RegexOptions.CultureInvariant)]
    private static partial Regex Pattern();
}
