using Marseilia.Application.Features.Inquiries.CreateInquiry;
using Shouldly;

namespace Marseilia.Application.Tests;

/// <summary>
/// The public forms and the API, held together by the real validator.
///
/// These cases are the payloads the two public pages send, field for field. They exist because the
/// forms and the API drifted: the pages sent kinds the validator refuses and no consent version, so
/// every inquiry was answered 422 and nothing was ever captured. A form that changes its payload
/// without changing this file should fail here.
/// </summary>
public sealed class CreateInquiryValidatorTests
{
    private static readonly CreateInquiryRequestValidator Validator = new();

    private static CreateInquiryRequest FromPropertyPage() =>
        new()
        {
            Kind = "property_enquiry",
            PropertyReference = "MLH-0142",
            Phone = "01000000999",
            FullName = null,
            BudgetMin = 1_500_000m,
            BudgetMax = 2_000_000m,
            Consent = true,
            ConsentVersion = "ar-v1",
            Source = "website_form",
        };

    private static CreateInquiryRequest FromSellOrRentPage() =>
        new()
        {
            Kind = "owner_request",
            Phone = "01000000999",
            FullName = null,
            Message = "شقة ٣ غرف في المحلة",
            Consent = true,
            ConsentVersion = "ar-v1",
            Source = "website_form",
        };

    [Fact]
    public void TheRequestPropertyPayloadPasses()
    {
        Validator.Validate(FromPropertyPage()).IsValid.ShouldBeTrue();
    }

    [Fact]
    public void TheSellOrRentPayloadPasses()
    {
        Validator.Validate(FromSellOrRentPage()).IsValid.ShouldBeTrue();
    }

    [Fact]
    public void AGeneralMessageWithoutAReferencePasses()
    {
        var request = FromPropertyPage() with { Kind = "contact_message", PropertyReference = null };

        Validator.Validate(request).IsValid.ShouldBeTrue();
    }

    [Theory]
    [InlineData("general")]
    [InlineData("sell_request")]
    public void TheNamesThePagesUsedToSendAreRefused(string kind)
    {
        var request = FromPropertyPage() with { Kind = kind };

        Validator.Validate(request).IsValid.ShouldBeFalse();
    }

    [Fact]
    public void AnInquiryWithoutAConsentVersionIsRefused()
    {
        var request = FromSellOrRentPage() with { ConsentVersion = string.Empty };

        Validator.Validate(request).IsValid.ShouldBeFalse();
    }
}
