using Marseilia.Application.Features.Properties.ArchiveProperty;
using Marseilia.Domain.Properties;
using Shouldly;

namespace Marseilia.Application.Tests;

/// <summary>
/// Archiving is the one destructive-looking action the dashboard offers, so the two
/// refusals are tested as hard as the happy path: a live listing and a listing with open
/// work must not disappear from the site because someone clicked the wrong row.
/// </summary>
public sealed class ArchivePropertyHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    [Fact]
    public async Task Archive_OnADraft_SoftDeletesTheRowAndSavesOnce()
    {
        var harness = new Harness();
        var property = harness.AddDraft();

        var result = await harness.Handler.HandleAsync(new ArchivePropertyRequest(property.Id), CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        property.IsDeleted.ShouldBeTrue();
        property.DeletedAtUtc.ShouldBe(Now);
        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task Archive_OnAPublishedListing_IsRefusedSoTheSiteNeverLosesALiveListing()
    {
        var harness = new Harness();
        var property = harness.AddPublished();

        var result = await harness.Handler.HandleAsync(new ArchivePropertyRequest(property.Id), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("published");
        property.IsDeleted.ShouldBeFalse();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task Archive_WhenTheUnitStillHasAnOpenLead_IsRefused()
    {
        var harness = new Harness();
        var property = harness.AddDraft();
        harness.Properties.HasOpenWork = true;

        var result = await harness.Handler.HandleAsync(new ArchivePropertyRequest(property.Id), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("open_work");
        property.IsDeleted.ShouldBeFalse();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task Archive_OnAMissingProperty_IsNotFound()
    {
        var harness = new Harness();

        var result = await harness.Handler.HandleAsync(new ArchivePropertyRequest(999), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("not_found");
    }

    private sealed class Harness
    {
        public FakePropertyRepository Properties { get; } = new();

        public FakeUnitOfWork UnitOfWork { get; } = new();

        public FakeClock Clock { get; } = new() { UtcNow = Now };

        public FakeCurrentUser User { get; } = new() { UserId = 7 };

        public ArchivePropertyHandler Handler => new(Properties, UnitOfWork, Clock, User);

        public Property AddDraft()
        {
            var property = Property.CreateDraft("شقة بثلاث غرف", 1, ListingType.Sale, 1, "flat-1", Now, 7, "DL-1001");
            Properties.Properties.Add(property);
            return property;
        }

        public Property AddPublished()
        {
            var property = AddDraft();
            property.ChangeStatus(PropertyStatus.Available, 1_500_000m, "نشر", Now, 7).IsSuccess.ShouldBeTrue();
            return property;
        }
    }
}
