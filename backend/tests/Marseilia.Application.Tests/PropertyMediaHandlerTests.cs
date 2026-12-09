using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Admin;
using Marseilia.Application.Features.Admin.Media;
using Marseilia.Domain.Properties;
using Shouldly;

namespace Marseilia.Application.Tests;

/// <summary>
/// The upload path without a database, a disk or an image library: the fake processor
/// returns three known byte arrays, the fake storage records the keys it was asked to
/// write, and the assertions are about what the handler promised.
/// </summary>
public sealed class PropertyMediaHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    [Fact]
    public async Task Upload_StoresThreeWidthsAndAddsOneRow()
    {
        var harness = new Harness();

        var result = await harness.Upload.HandleAsync(
            new UploadPropertyMediaRequest(1, new MemoryStream([1, 2, 3]), "photo.jpg", "image/jpeg", "  صالة  "),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        harness.Storage.Saved.Count.ShouldBe(3);
        harness.Storage.Saved.ShouldAllBe(key => key.EndsWith(".webp"));
        harness.Storage.Saved.Any(key => key.EndsWith("-1600.webp")).ShouldBeTrue();
        harness.Property.Media.Count.ShouldBe(1);
        harness.Property.Media.Single().IsPrimary.ShouldBeTrue();
        harness.Property.Media.Single().AltAr.ShouldBe("صالة");
        harness.UnitOfWork.SaveCount.ShouldBe(1);
        result.Value.Url.ShouldEndWith("-800.webp");
    }

    [Fact]
    public async Task Upload_WhenThePropertyAlreadyHasTwentyPhotos_IsRefused()
    {
        var harness = new Harness();
        for (var i = 1; i <= 20; i++)
        {
            harness.Property.AddMedia(Media(i, $"properties/1/{i}.webp"));
        }

        var result = await harness.Upload.HandleAsync(
            new UploadPropertyMediaRequest(1, new MemoryStream([1]), "photo.jpg", "image/jpeg", null),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("validation_failed");
        harness.Storage.Saved.ShouldBeEmpty();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task Upload_WhenTheFileIsNotAnImage_ReturnsValidationNotAnException()
    {
        var harness = new Harness(new ThrowingProcessor());

        var result = await harness.Upload.HandleAsync(
            new UploadPropertyMediaRequest(1, new MemoryStream([1]), "notes.txt", "text/plain", null),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("validation_failed");
        harness.Storage.Saved.ShouldBeEmpty();
    }

    [Fact]
    public async Task Delete_RemovesTheRowAndTheThreeStoredWidths()
    {
        var harness = new Harness();
        harness.Property.AddMedia(Media(5, "properties/1/abc.webp", primary: true));

        var result = await harness.Delete.HandleAsync(new DeletePropertyMediaRequest(1, 5), CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        harness.Property.Media.ShouldBeEmpty();
        harness.Storage.Deleted.Count.ShouldBe(3);
        harness.Storage.Deleted.ShouldContain("properties/1/abc-800.webp");
    }

    [Fact]
    public async Task Reorder_WithAPartialList_IsRefusedBeforeAnythingIsSaved()
    {
        var harness = new Harness();
        harness.Property.AddMedia(Media(5, "properties/1/a.webp"));
        harness.Property.AddMedia(Media(6, "properties/1/b.webp"));

        var result = await harness.Reorder.HandleAsync(new ReorderPropertyMediaRequest(1, [6]), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
        harness.Property.Media.Single(m => m.Id == 5).IsPrimary.ShouldBeTrue();
    }

    private static PropertyMedia Media(long id, string key, bool primary = false)
    {
        var media = new PropertyMedia { PropertyId = 1, StorageKey = key, IsPrimary = primary };
        EntityIds.Assign(media, id);
        return media;
    }

    private sealed class Harness
    {
        public Harness(IImageProcessor? processor = null)
        {
            Processor = processor ?? new FakeImageProcessor();
            Property = Property.CreateDraft("شقة ١٢٠ متر شارع الإنتاج", 1, ListingType.Sale, 1, "dl-1001-apartment", Now, 7, "DL-1001");
            Property.AssignReference("DL-1001");
            EntityIds.Assign(Property, 1);
            Properties.Properties.Add(Property);

            Upload = new UploadPropertyMediaHandler(Properties, Processor, Storage, UnitOfWork, Clock, User);
            Delete = new DeletePropertyMediaHandler(Properties, Storage, UnitOfWork);
            Reorder = new ReorderPropertyMediaHandler(Properties, Storage, UnitOfWork);
        }

        public Property Property { get; }

        public FakePropertyRepository Properties { get; } = new();

        public FakeUnitOfWork UnitOfWork { get; } = new();

        public FakeClock Clock { get; } = new() { UtcNow = Now };

        public FakeCurrentUser User { get; } = new() { UserId = 7 };

        public FakeMediaStorage Storage { get; } = new();

        public IImageProcessor Processor { get; }

        public UploadPropertyMediaHandler Upload { get; }

        public DeletePropertyMediaHandler Delete { get; }

        public ReorderPropertyMediaHandler Reorder { get; }
    }

    private sealed class FakeMediaStorage : IMediaStorage
    {
        public List<string> Saved { get; } = [];

        public List<string> Deleted { get; } = [];

        public Task<string> SaveAsync(string storageKey, Stream content, string contentType, CancellationToken cancellationToken)
        {
            Saved.Add(storageKey);
            return Task.FromResult(storageKey);
        }

        public Task DeleteAsync(string storageKey, CancellationToken cancellationToken)
        {
            Deleted.Add(storageKey);
            return Task.CompletedTask;
        }

        public string GetPublicUrl(string storageKey, int width)
        {
            var name = Path.GetFileNameWithoutExtension(storageKey);
            var directory = Path.GetDirectoryName(storageKey)?.Replace('\\', '/') ?? string.Empty;
            return string.IsNullOrEmpty(directory) ? $"/media/{name}-{width}.webp" : $"/media/{directory}/{name}-{width}.webp";
        }
    }

    private sealed class FakeImageProcessor : IImageProcessor
    {
        public Task<ProcessedImage> ProcessAsync(Stream source, CancellationToken cancellationToken) =>
            Task.FromResult(new ProcessedImage([1], [2], [3], 1600, 1200, "image/webp", "blur"));
    }

    private sealed class ThrowingProcessor : IImageProcessor
    {
        public Task<ProcessedImage> ProcessAsync(Stream source, CancellationToken cancellationToken) =>
            throw new UnsupportedMediaException("الملف مش صورة صالحة");
    }
}
