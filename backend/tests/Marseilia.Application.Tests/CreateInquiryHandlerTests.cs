using Marseilia.Application.Features.Inquiries.CreateInquiry;
using Marseilia.Domain.Crm;
using Marseilia.Domain.Properties;
using Shouldly;

namespace Marseilia.Application.Tests;

/// <summary>
/// The visitor-to-lead write. These tests cover the three things that decide whether
/// the office trusts the lead list: consent is stored, a double submit is not a second
/// lead, and a caught bot does not create one.
/// </summary>
public sealed class CreateInquiryHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    [Fact]
    public async Task Handle_WhenRequestIsValid_CreatesInquiryAndLead()
    {
        var harness = new Harness();
        var property = harness.SeedProperty("DL-1042");

        var result = await harness.Handler.HandleAsync(
            Request(property.ReferenceCode, formRenderedAt: Now.AddSeconds(-5)),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        result.Value.InquiryReference.ShouldStartWith("INQ-2026-");
        result.Value.LeadReference.ShouldBe("L-000001");
        harness.Inquiries.Added.Count.ShouldBe(1);
        harness.Leads.Added.Count.ShouldBe(1);
        harness.Leads.Added[0].ContactId.ShouldBe(harness.Contacts.Added[0].Id);
        harness.Leads.Added[0].PropertyId.ShouldBe(property.Id);
        harness.Inquiries.Added[0].ConsentVersion.ShouldBe("ar-v1");
        harness.Inquiries.Added[0].Status.ShouldBe(InquiryStatus.Linked);
    }

    [Fact]
    public async Task Handle_WhenSameIdempotencyKeyRepeats_ReturnsOriginalReferenceAndOneLead()
    {
        var harness = new Harness();
        var property = harness.SeedProperty("DL-1042");
        var request = Request(property.ReferenceCode, Now.AddSeconds(-5)) with { IdempotencyKey = "key-1" };

        var first = await harness.Handler.HandleAsync(request, CancellationToken.None);
        var second = await harness.Handler.HandleAsync(request, CancellationToken.None);

        first.IsSuccess.ShouldBeTrue();
        second.IsSuccess.ShouldBeTrue();
        second.Value.IsDuplicate.ShouldBeTrue();
        second.Value.InquiryReference.ShouldBe(first.Value.InquiryReference);
        harness.Inquiries.Added.Count.ShouldBe(1);
        harness.Leads.Added.Count.ShouldBe(1);
    }

    [Fact]
    public async Task Handle_WhenHoneypotIsFilled_StoresDiscardedInquiryAndNoLead()
    {
        var harness = new Harness();
        var property = harness.SeedProperty("DL-1042");

        var result = await harness.Handler.HandleAsync(
            Request(property.ReferenceCode, Now.AddSeconds(-5)) with { Honeypot = "http://spam.example" },
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        result.Value.LeadReference.ShouldBeNull();
        harness.Inquiries.Added.Single().Status.ShouldBe(InquiryStatus.Discarded);
        harness.Leads.Added.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_WhenFormIsSubmittedInstantly_StoresDiscardedInquiry()
    {
        var harness = new Harness();
        var property = harness.SeedProperty("DL-1042");

        var result = await harness.Handler.HandleAsync(
            Request(property.ReferenceCode, Now.AddMilliseconds(-200)),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        harness.Inquiries.Added.Single().Status.ShouldBe(InquiryStatus.Discarded);
    }

    [Fact]
    public async Task Handle_WhenPropertyReferenceIsUnknown_ReturnsValidationError()
    {
        var harness = new Harness();

        var result = await harness.Handler.HandleAsync(
            Request("DL-9999", Now.AddSeconds(-5)),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("validation_failed");
        harness.Inquiries.Added.ShouldBeEmpty();
    }

    private static CreateInquiryRequest Request(string? propertyReference, DateTimeOffset formRenderedAt) => new()
    {
        Kind = "property_enquiry",
        PropertyReference = propertyReference,
        FullName = "أحمد محمود",
        Phone = "01012345678",
        Message = "عايز أشوف الشقة بكرة",
        Source = "website_form",
        SourceDetail = "/property/dl-1042",
        Consent = true,
        ConsentVersion = "ar-v1",
        FormRenderedAt = formRenderedAt,
    };

    private sealed class Harness
    {
        public FakeClock Clock { get; } = new() { UtcNow = Now };

        public FakeInquiryRepository Inquiries { get; } = new();

        public FakeContactRepository Contacts { get; } = new();

        public FakeLeadRepository Leads { get; } = new();

        public FakePropertyRepository Properties { get; } = new();

        public CreateInquiryHandler Handler { get; }

        public Harness()
        {
            Handler = new CreateInquiryHandler(
                Inquiries,
                Properties,
                Contacts,
                Leads,
                new FakeReferenceCodeGenerator(),
                new FakeIdempotencyStore(),
                new FakeReferenceDataRepository(),
                new FakeUnitOfWork(),
                Clock,
                new FakeCurrentUser());
        }

        public Property SeedProperty(string reference)
        {
            var property = Property.CreateDraft(
                "شقة ١٢٣ متر",
                1,
                ListingType.Sale,
                locationId: 3,
                slug: $"property-{reference.ToLowerInvariant()}",
                Now,
                byUserId: 1,
                referenceCode: reference);

            Properties.AddAsync(property, CancellationToken.None).GetAwaiter().GetResult();
            return property;
        }
    }
}
