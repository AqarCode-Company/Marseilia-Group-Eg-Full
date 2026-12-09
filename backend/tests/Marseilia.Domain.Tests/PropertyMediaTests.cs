using Marseilia.Domain.Properties;
using Shouldly;

namespace Marseilia.Domain.Tests;

/// <summary>
/// The gallery rules: the first photo is the primary one, removing a photo closes the gap,
/// and a reorder that does not name every photo is refused rather than half-applied.
/// </summary>
public sealed class PropertyMediaTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    [Fact]
    public void AddMedia_FirstPhotoBecomesPrimary()
    {
        var property = NewProperty();

        property.AddMedia(NewMedia(1, "properties/1/a.webp"));
        property.AddMedia(NewMedia(2, "properties/1/b.webp"));

        property.Media.Count.ShouldBe(2);
        property.Media.Single(m => m.Id == 1).IsPrimary.ShouldBeTrue();
        property.Media.Single(m => m.Id == 2).IsPrimary.ShouldBeFalse();
    }

    [Fact]
    public void RemoveMedia_PromotesTheNextPhotoAndClosesTheGap()
    {
        var property = NewProperty();
        property.AddMedia(NewMedia(1, "properties/1/a.webp", sortOrder: 0));
        property.AddMedia(NewMedia(2, "properties/1/b.webp", sortOrder: 1));
        property.AddMedia(NewMedia(3, "properties/1/c.webp", sortOrder: 2));

        var result = property.RemoveMedia(1);

        result.IsSuccess.ShouldBeTrue();
        property.Media.Count.ShouldBe(2);
        property.Media.Single(m => m.Id == 2).IsPrimary.ShouldBeTrue();
        property.Media.Single(m => m.Id == 2).SortOrder.ShouldBe((short)0);
        property.Media.Single(m => m.Id == 3).SortOrder.ShouldBe((short)1);
    }

    [Fact]
    public void RemoveMedia_WhenThePhotoIsNotOnThisProperty_ReturnsNotFound()
    {
        var property = NewProperty();
        property.AddMedia(NewMedia(1, "properties/1/a.webp"));

        var result = property.RemoveMedia(99);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("not_found");
        property.Media.Count.ShouldBe(1);
    }

    [Fact]
    public void ReorderMedia_WithAPartialList_IsRefusedAndChangesNothing()
    {
        var property = NewProperty();
        property.AddMedia(NewMedia(1, "properties/1/a.webp", sortOrder: 0));
        property.AddMedia(NewMedia(2, "properties/1/b.webp", sortOrder: 1));

        var result = property.ReorderMedia([2]);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("validation_failed");
        property.Media.Single(m => m.Id == 1).IsPrimary.ShouldBeTrue();
    }

    [Fact]
    public void ReorderMedia_MovesThePrimaryFlagToTheFirstId()
    {
        var property = NewProperty();
        property.AddMedia(NewMedia(1, "properties/1/a.webp", sortOrder: 0));
        property.AddMedia(NewMedia(2, "properties/1/b.webp", sortOrder: 1));
        property.AddMedia(NewMedia(3, "properties/1/c.webp", sortOrder: 2));

        var result = property.ReorderMedia([3, 1, 2]);

        result.IsSuccess.ShouldBeTrue();
        property.Media.Single(m => m.Id == 3).IsPrimary.ShouldBeTrue();
        property.Media.Single(m => m.Id == 3).SortOrder.ShouldBe((short)0);
        property.Media.Single(m => m.Id == 1).SortOrder.ShouldBe((short)1);
        property.Media.Single(m => m.Id == 2).SortOrder.ShouldBe((short)2);
        property.Media.Count(m => m.IsPrimary).ShouldBe(1);
    }

    [Fact]
    public void SetMediaAlt_TrimsAndClearsBlankText()
    {
        var property = NewProperty();
        property.AddMedia(NewMedia(1, "properties/1/a.webp"));

        property.SetMediaAlt(1, "  صالة الشقة  ").IsSuccess.ShouldBeTrue();
        property.Media.Single().AltAr.ShouldBe("صالة الشقة");

        property.SetMediaAlt(1, "   ").IsSuccess.ShouldBeTrue();
        property.Media.Single().AltAr.ShouldBeNull();
    }

    private static Property NewProperty()
    {
        var property = Property.CreateDraft(
            "شقة ١٢٠ متر شارع الإنتاج",
            propertyTypeId: 1,
            ListingType.Sale,
            locationId: 1,
            "dl-1001-apartment",
            Now,
            byUserId: 7,
            "DL-1001");

        property.AssignReference("DL-1001");
        return property;
    }

    private static PropertyMedia NewMedia(long id, string key, short sortOrder = 0)
    {
        var media = new PropertyMedia
        {
            PropertyId = 1,
            StorageKey = key,
            ContentType = "image/webp",
            ByteSize = 1024,
            Width = 1600,
            Height = 1200,
            SortOrder = sortOrder,
            CreatedAtUtc = Now,
        };

        SetId(media, id);
        return media;
    }

    /// <summary>Ids come from the database; the tests set them the way the repository fake does.</summary>
    private static void SetId(object entity, long id)
    {
        var property = entity.GetType().GetProperty("Id", System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance);
        property?.SetValue(entity, id);
    }
}
