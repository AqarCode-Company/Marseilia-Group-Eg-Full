using FluentValidation;
using Marseilia.Application.Features.Content;
using Marseilia.Domain.Identity;
using Shouldly;

namespace Marseilia.Application.Tests;

public sealed class ContentBlockHandlerTests
{
    private sealed class Harness
    {
        public FakeContentBlockRepository Repo { get; } = new();
        public FakeUnitOfWork Uow { get; } = new();
        public FakeCurrentUser User { get; } = new()
        {
            UserId = 7,
            Permissions = new HashSet<string> { PermissionCodes.SettingsManage },
        };

        public CreateContentBlockHandler Create => new(Repo, Uow, new FakeClock(), User);
        public UpdateContentBlockHandler Update => new(Repo, Uow, new FakeClock(), User);
        public DeleteContentBlockHandler Delete => new(Repo, Uow, User);
        public ListContentBlocksHandler List => new(Repo, User);
        public GetContentBlockHandler Get => new(Repo, User);
    }

    private static CreateContentBlockRequest Ar(string key = "about.intro", string? body = "<p>مرحبا</p>") =>
        new(key, "ar", "عنوان", body, true, "Probable");

    [Fact]
    public async Task Create_Arabic_SavesOnceAndStampsTheUser()
    {
        var h = new Harness();
        var r = await h.Create.HandleAsync(Ar(), CancellationToken.None);

        r.IsSuccess.ShouldBeTrue();
        r.Value.Key.ShouldBe("about.intro");
        h.Repo.Rows.Single().UpdatedByUserId.ShouldBe(7);
        h.Uow.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task Create_DuplicateKeyAndLocale_IsRejectedWithDuplicate()
    {
        var h = new Harness();
        await h.Create.HandleAsync(Ar(), CancellationToken.None);

        var r = await h.Create.HandleAsync(Ar(), CancellationToken.None);

        r.IsFailure.ShouldBeTrue();
        r.Error.Code.ShouldBe("duplicate");
        h.Repo.Rows.Count.ShouldBe(1);
    }

    [Fact]
    public async Task Create_EnglishWithEmptyFields_IsAllowedOnceArabicExists()
    {
        var h = new Harness();
        await h.Create.HandleAsync(Ar(), CancellationToken.None);

        var r = await h.Create.HandleAsync(new("about.intro", "en", null, "", false, null), CancellationToken.None);

        r.IsSuccess.ShouldBeTrue();
        r.Value.BodyHtml.ShouldBeNull();
    }

    [Fact]
    public async Task Create_EnglishWithoutArabic_IsRejected()
    {
        var h = new Harness();
        var r = await h.Create.HandleAsync(new("about.intro", "en", "t", "<p>x</p>", true, null), CancellationToken.None);

        r.IsFailure.ShouldBeTrue();
        h.Repo.Rows.ShouldBeEmpty();
    }

    [Fact]
    public async Task Create_WithoutPermission_IsForbidden()
    {
        var h = new Harness();
        h.User.Permissions = new HashSet<string>();

        var r = await h.Create.HandleAsync(Ar(), CancellationToken.None);

        r.Error.Code.ShouldBe("forbidden");
        h.Repo.Rows.ShouldBeEmpty();
        (await h.List.HandleAsync(new(null), CancellationToken.None)).Error.Code.ShouldBe("forbidden");
    }

    [Fact]
    public async Task Update_ChangesBodyButNotKey_AndRejectsAKeyChange()
    {
        var h = new Harness();
        var id = (await h.Create.HandleAsync(Ar(), CancellationToken.None)).Value.Id;

        var ok = await h.Update.HandleAsync(new(id, "about.intro", "ar", "جديد", "<p>جديد</p>", true, "Confirmed"), CancellationToken.None);
        var renamed = await h.Update.HandleAsync(new(id, "about.other", null, "x", "<p>x</p>", true, null), CancellationToken.None);

        ok.IsSuccess.ShouldBeTrue();
        h.Repo.Rows.Single().BlockKey.ShouldBe("about.intro");
        h.Repo.Rows.Single().BodyHtml.ShouldBe("<p>جديد</p>");
        renamed.IsFailure.ShouldBeTrue();
        renamed.Error.Code.ShouldBe("validation_failed");
    }

    [Fact]
    public async Task Update_ArabicBodyCannotBeBlanked()
    {
        var h = new Harness();
        var id = (await h.Create.HandleAsync(Ar(), CancellationToken.None)).Value.Id;

        var r = await h.Update.HandleAsync(new(id, null, null, null, "  ", true, null), CancellationToken.None);

        r.IsFailure.ShouldBeTrue();
        h.Repo.Rows.Single().BodyHtml.ShouldBe("<p>مرحبا</p>");
    }

    [Fact]
    public async Task Update_UnknownId_IsNotFound()
    {
        var r = await new Harness().Update.HandleAsync(new(99, null, null, null, "x", true, null), CancellationToken.None);
        r.Error.Code.ShouldBe("not_found");
    }

    [Fact]
    public async Task Delete_ArabicWithATranslation_IsRefused_ThenEnglishThenArabicSucceed()
    {
        var h = new Harness();
        var ar = (await h.Create.HandleAsync(Ar(), CancellationToken.None)).Value.Id;
        var en = (await h.Create.HandleAsync(new("about.intro", "en", null, null, false, null), CancellationToken.None)).Value.Id;

        (await h.Delete.HandleAsync(new(ar), CancellationToken.None)).IsFailure.ShouldBeTrue();
        (await h.Delete.HandleAsync(new(en), CancellationToken.None)).IsSuccess.ShouldBeTrue();
        (await h.Delete.HandleAsync(new(ar), CancellationToken.None)).IsSuccess.ShouldBeTrue();
        h.Repo.Rows.ShouldBeEmpty();
    }

    [Fact]
    public async Task ListAndGet_ReturnUnpublishedRowsToo()
    {
        var h = new Harness();
        await h.Create.HandleAsync(Ar() with { IsPublished = false }, CancellationToken.None);

        (await h.List.HandleAsync(new(null), CancellationToken.None)).Value.Count.ShouldBe(1);
        (await h.Get.HandleAsync(new(1), CancellationToken.None)).Value.IsPublished.ShouldBeFalse();
    }

    [Theory]
    [InlineData("", "ar", "<p>x</p>", null)]          // empty key
    [InlineData("has space", "ar", "<p>x</p>", null)]  // bad key
    [InlineData("k", "fr", "<p>x</p>", null)]          // bad locale
    [InlineData("k", "ar", "", null)]                  // Arabic body required
    [InlineData("k", "ar", "<p>x</p>", "Observed")]    // status the table rejects
    public void Validator_RejectsBadCreateRequests(string key, string locale, string body, string? status)
    {
        var result = new CreateContentBlockRequestValidator().Validate(new CreateContentBlockRequest(key, locale, null, body, true, status));
        result.IsValid.ShouldBeFalse();
    }

    [Fact]
    public void Validator_AcceptsEnglishWithEveryOptionalFieldEmpty()
    {
        new CreateContentBlockRequestValidator().Validate(new CreateContentBlockRequest("k", "en", null, null, false, null)).IsValid.ShouldBeTrue();
    }
}
