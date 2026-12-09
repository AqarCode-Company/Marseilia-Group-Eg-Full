using System.Net;
using System.Net.Http.Json;
using Shouldly;

namespace Marseilia.Api.IntegrationTests;

/// <summary>
/// The public contract, tested against a real database: the documented status codes,
/// the identity flag in the bootstrap payload, and the 422 that protects the inquiry
/// form. Docker is required; without it the tests skip instead of failing.
/// </summary>
public sealed class PublicApiTests(MarseiliaApiFactory factory) : IClassFixture<MarseiliaApiFactory>
{
    [Fact]
    public async Task HealthLive_ReturnsOkWithoutADatabase()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/health/live", TestContext.Current.CancellationToken);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
    }

    [Fact]
    public async Task SiteBootstrap_ReturnsTheIdentityFlagFromSettings()
    {
        SkipIfUnavailable();
        var client = factory.CreateClient();

        var site = await client.GetFromJsonAsync<SiteBootstrapDto>("/api/v1/public/site", TestContext.Current.CancellationToken);

        site.ShouldNotBeNull();
        site.Identity.IdentityConfirmed.ShouldBeFalse();
        site.Identity.TradingNameAr.ShouldBe("مرسيليا");
        site.Branding.PrimaryColor.ShouldBe("#00A549");
    }

    [Fact]
    public async Task PropertyDetail_WhenReferenceIsUnknown_ReturnsNotFound()
    {
        SkipIfUnavailable();
        var client = factory.CreateClient();

        var response = await client.GetAsync("/api/v1/public/properties/DL-9999", TestContext.Current.CancellationToken);

        response.StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task CreateInquiry_WithoutConsent_Returns422WithCodeAndTraceId()
    {
        SkipIfUnavailable();
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/public/inquiries",
            new
            {
                kind = "property_enquiry",
                propertyReference = "DL-1042",
                fullName = "أحمد محمود",
                phone = "01012345678",
                consent = false,
                consentVersion = "ar-v1",
                formRenderedAt = DateTimeOffset.UtcNow.AddSeconds(-5),
            },
            TestContext.Current.CancellationToken);

        response.StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
        var body = await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);
        body.ShouldContain("validation_failed");
        body.ShouldContain("traceId");
    }

    [Fact]
    public async Task AdminProperties_WithoutAToken_ReturnsUnauthorized()
    {
        SkipIfUnavailable();
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/admin/properties",
            new { titleAr = "شقة" },
            TestContext.Current.CancellationToken);

        response.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    private void SkipIfUnavailable()
    {
        if (!factory.IsAvailable)
        {
            Assert.Skip(factory.SkipReason ?? "Docker is not available.");
        }
    }

    private sealed record SiteBootstrapDto(IdentityDto Identity, BrandingDto Branding);

    private sealed record IdentityDto(string? TradingNameAr, bool IdentityConfirmed);

    private sealed record BrandingDto(string PrimaryColor);
}
