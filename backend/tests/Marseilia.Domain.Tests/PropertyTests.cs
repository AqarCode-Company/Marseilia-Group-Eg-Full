using Marseilia.Domain.Common;
using Marseilia.Domain.Properties;
using Shouldly;

namespace Marseilia.Domain.Tests;

/// <summary>
/// The rules the office depends on. Every transition and every refusal has a test,
/// because a silent status change is a customer argument nobody can settle.
/// </summary>
public sealed class PropertyTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    [Fact]
    public void ChangeStatus_WhenPublishingWithoutReference_ReturnsCannotPublish()
    {
        var property = NewDraft(reference: string.Empty);

        var result = property.ChangeStatus(PropertyStatus.Available, null, null, Now, byUserId: 1);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("invalid_transition");
        property.Status.ShouldBe(PropertyStatus.Draft);
    }

    [Fact]
    public void ChangeStatus_WhenPublishingWithReference_SetsPublishedAtAndWritesHistory()
    {
        var property = NewDraft("DL-1042");

        var result = property.ChangeStatus(PropertyStatus.Available, 1_250_000m, "أول نشر", Now, byUserId: 7);

        result.IsSuccess.ShouldBeTrue();
        property.Status.ShouldBe(PropertyStatus.Available);
        property.PublishedAtUtc.ShouldBe(Now);
        property.History.Count.ShouldBe(1);
        property.History.Single().NewPrice.ShouldBe(1_250_000m);
        property.History.Single().ChangedByUserId.ShouldBe(7);
    }

    [Fact]
    public void ChangeStatus_WhenReopeningASoldProperty_ReturnsCannotReopen()
    {
        var property = NewDraft("DL-1042");
        property.ChangeStatus(PropertyStatus.Available, 1_000_000m, null, Now, 1).IsSuccess.ShouldBeTrue();
        property.ChangeStatus(PropertyStatus.Sold, 1_000_000m, null, Now, 1).IsSuccess.ShouldBeTrue();

        var result = property.ChangeStatus(PropertyStatus.Available, 1_000_000m, null, Now, 1);

        result.IsFailure.ShouldBeTrue();
        result.Error.Message.ShouldContain("كود جديد");
        property.Status.ShouldBe(PropertyStatus.Sold);
    }

    [Fact]
    public void ChangeStatus_WhenNothingChanges_IsRefusedAndWritesNoHistory()
    {
        var property = NewDraft("DL-1042");
        property.ChangeStatus(PropertyStatus.Available, 900_000m, null, Now, 1).IsSuccess.ShouldBeTrue();

        var result = property.ChangeStatus(PropertyStatus.Available, 900_000m, null, Now, 1);

        result.IsFailure.ShouldBeTrue();
        property.History.Count.ShouldBe(1);
    }

    [Fact]
    public void ChangeStatus_WhenPriceIsNegative_IsRefused()
    {
        var property = NewDraft("DL-1042");

        var result = property.ChangeStatus(PropertyStatus.Available, -1m, null, Now, 1);

        result.IsFailure.ShouldBeTrue();
        property.Price.ShouldBeNull();
    }

    [Fact]
    public void PriceOnRequest_IsTrueWhilePriceIsNull()
    {
        var property = NewDraft("DL-1042");

        property.PriceOnRequest.ShouldBeTrue();
        property.PriceMoney.ShouldBeNull();
    }

    [Fact]
    public void SetListingType_WhenRentWithoutPeriod_Throws()
    {
        var property = NewDraft("DL-1042");

        Should.Throw<DomainException>(() => property.SetListingType(ListingType.Rent, null));
    }

    [Fact]
    public void SetInitialPrice_AfterPublish_Throws()
    {
        var property = NewDraft("DL-1042");
        property.ChangeStatus(PropertyStatus.Available, 1m, null, Now, 1);

        Should.Throw<DomainException>(() => property.SetInitialPrice(500_000m, "EGP", null));
    }

    private static Property NewDraft(string reference)
    {
        var property = Property.CreateDraft(
            "شقة ١٢٣ متر",
            propertyTypeId: 1,
            ListingType.Sale,
            locationId: 3,
            slug: "dl-1042-apartment",
            Now,
            byUserId: 1,
            referenceCode: reference);

        if (!string.IsNullOrEmpty(reference))
        {
            property.AssignReference(reference);
        }

        return property;
    }
}
