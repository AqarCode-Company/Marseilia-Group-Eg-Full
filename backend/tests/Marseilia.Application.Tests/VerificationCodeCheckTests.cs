using Marseilia.Application.Common;

namespace Marseilia.Application.Tests;

/// <summary>
/// A verification code decides whether the office stands behind a fact. Reading a stored row may
/// fall back to Unverified, but a request may not: a mistyped code would be stored as "not confirmed"
/// and read afterwards as a decision nobody made.
/// </summary>
public sealed class VerificationCodeCheckTests
{
    [Theory]
    [InlineData("Confirmed")]
    [InlineData("Probable")]
    [InlineData("Possible")]
    [InlineData("Observed")]
    [InlineData("NotPublished")]
    [InlineData("Unverified")]
    [InlineData("confirmed")]
    [InlineData(null)]
    [InlineData("")]
    public void Accepts_a_code_the_column_holds_and_an_empty_value(string? code)
    {
        Assert.Null(VerificationCodeCheck.Check(code));
    }

    [Theory]
    [InlineData("confimred")]
    [InlineData("verified")]
    [InlineData("0")]
    public void Refuses_a_code_the_column_does_not_hold(string code)
    {
        var refusal = VerificationCodeCheck.Check(code);

        Assert.NotNull(refusal);
        Assert.Equal("validation_failed", refusal!.Code);
        Assert.Equal("verificationStatus", refusal.FieldErrors!.Keys.Single());
    }
}
