namespace Marseilia.Domain.Common;

/// <summary>
/// How much the research (or the owner) actually established. The website hides or
/// labels anything that is not <see cref="Confirmed"/>.
/// </summary>
public enum VerificationStatus
{
    Confirmed = 0,
    Probable = 1,
    Possible = 2,
    Observed = 3,
    Unverified = 4,
    NotPublished = 5,
}

public static class VerificationStatusCodes
{
    public static string ToCode(this VerificationStatus status) => status switch
    {
        VerificationStatus.Confirmed => "Confirmed",
        VerificationStatus.Probable => "Probable",
        VerificationStatus.Possible => "Possible",
        VerificationStatus.Observed => "Observed",
        VerificationStatus.NotPublished => "NotPublished",
        _ => "Unverified",
    };

    /// <summary>
    /// The codes the column holds. Reading a stored row may fall back to Unverified, but a request
    /// may not: a mistyped code would be stored as "not confirmed" and read as a decision nobody made.
    /// </summary>
    public static readonly string[] AllCodes =
        ["Confirmed", "Probable", "Possible", "Observed", "NotPublished", "Unverified"];

    /// <summary>Whether a request's code is one the column holds. An empty value means "not given".</summary>
    public static bool IsKnown(string? code) =>
        string.IsNullOrWhiteSpace(code) ||
        AllCodes.Contains(code.Trim(), StringComparer.OrdinalIgnoreCase);

    public static VerificationStatus FromCode(string? code) => code switch
    {
        "Confirmed" => VerificationStatus.Confirmed,
        "Probable" => VerificationStatus.Probable,
        "Possible" => VerificationStatus.Possible,
        "Observed" => VerificationStatus.Observed,
        "NotPublished" => VerificationStatus.NotPublished,
        _ => VerificationStatus.Unverified,
    };
}
