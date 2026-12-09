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
