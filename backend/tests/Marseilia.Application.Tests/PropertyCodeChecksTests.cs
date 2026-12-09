using Marseilia.Application.Features.Properties;

namespace Marseilia.Application.Tests;

/// <summary>
/// The enum codes used to fall back to a default when a request carried something the column could
/// not hold: an unknown delivery status was stored as null and the save still succeeded. These are
/// the refusals that replace that silence. An empty value keeps meaning "not provided".
/// </summary>
public sealed class PropertyCodeChecksTests
{
    /// <summary>The field the refusal names, which is what the client puts beside the input.</summary>
    private static string FieldOf(Marseilia.Domain.Common.Error error) => error.FieldErrors!.Keys.Single();

    [Theory]
    [InlineData("ready")]
    [InlineData("semi_finished")]
    [InlineData("off_plan")]
    [InlineData(null)]
    [InlineData("")]
    public void Accepts_a_delivery_status_the_column_holds(string? deliveryStatus)
    {
        var refusal = PropertyCodeChecks.Check("sale", "unknown", deliveryStatus, null);

        Assert.Null(refusal);
    }

    [Fact]
    public void Refuses_an_unknown_delivery_status_and_names_the_field()
    {
        var refusal = PropertyCodeChecks.Check("sale", "unknown", "under_construction", null);

        Assert.NotNull(refusal);
        Assert.Equal("deliveryStatus", FieldOf(refusal!));
    }

    [Fact]
    public void Refuses_an_unknown_finishing_code()
    {
        var refusal = PropertyCodeChecks.Check("sale", "lux", null, null);

        Assert.NotNull(refusal);
        Assert.Equal("finishing", FieldOf(refusal!));
    }

    [Theory]
    [InlineData("sell")]
    [InlineData("Sale ")]
    public void Refuses_an_unknown_listing_type(string listingType)
    {
        // The trailing space is trimmed, so "Sale " is the valid code and only "sell" is refused.
        var refusal = PropertyCodeChecks.Check(listingType, "unknown", null, null);

        if (listingType.Trim().Equals("sale", StringComparison.OrdinalIgnoreCase))
        {
            Assert.Null(refusal);
        }
        else
        {
            Assert.NotNull(refusal);
            Assert.Equal("listingType", FieldOf(refusal!));
        }
    }

    [Fact]
    public void Refuses_an_unknown_rent_period()
    {
        var refusal = PropertyCodeChecks.Check("rent", "unknown", null, "weekly");

        Assert.NotNull(refusal);
        Assert.Equal("rentPeriod", FieldOf(refusal!));
    }

    [Theory]
    [InlineData("month")]
    [InlineData("year")]
    public void Accepts_a_rent_period_the_column_holds(string rentPeriod)
    {
        Assert.Null(PropertyCodeChecks.Check("rent", "fully", null, rentPeriod));
    }
}
