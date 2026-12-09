using Marseilia.Domain.Common.ValueObjects;
using Shouldly;

namespace Marseilia.Domain.Tests;

/// <summary>
/// The phone is the identity of a contact, so 01066675512 and +201066675512 must land
/// on one row. A wrong normalisation here duplicates every customer.
/// </summary>
public sealed class PhoneNumberTests
{
    [Theory]
    [InlineData("01066675512")]
    [InlineData("+201066675512")]
    [InlineData("00201066675512")]
    [InlineData("201066675512")]
    [InlineData("0106 667 5512")]
    public void Create_WhenMobileInAnyCommonForm_NormalisesToE164(string raw)
    {
        var result = PhoneNumber.Create(raw);

        result.IsSuccess.ShouldBeTrue();
        result.Value.E164.ShouldBe("+201066675512");
        result.Value.IsMobile.ShouldBeTrue();
    }

    [Theory]
    [InlineData("0402253301")]
    [InlineData("+20402253301")]
    public void Create_WhenLandline_NormalisesAndKeepsAreaCode(string raw)
    {
        var result = PhoneNumber.Create(raw);

        result.IsSuccess.ShouldBeTrue();
        result.Value.E164.ShouldBe("+20402253301");
        result.Value.IsMobile.ShouldBeFalse();
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("12345")]
    [InlineData("01666666666")]
    [InlineData("hello")]
    public void Create_WhenInvalid_ReturnsArabicValidationError(string raw)
    {
        var result = PhoneNumber.Create(raw);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("validation_failed");
        result.Error.Message.ShouldContain("01");
    }
}
