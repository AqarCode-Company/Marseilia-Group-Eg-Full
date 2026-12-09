using Marseilia.Domain.Common;

namespace Marseilia.Application.Common;

/// <summary>
/// The refusal a write returns when a request carries a verification code the column cannot hold.
/// Shared by every screen that sets one, so the wording and the field name are the same wherever the
/// office types it.
/// </summary>
public static class VerificationCodeCheck
{
    public const string Field = "verificationStatus";

    public static Error? Check(string? code) =>
        VerificationStatusCodes.IsKnown(code)
            ? null
            : Error.Validation(
                Field,
                "حالة التأكيد لازم تكون واحدة من: Confirmed, Probable, Possible, Observed, NotPublished, Unverified");
}
