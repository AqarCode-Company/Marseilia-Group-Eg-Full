using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Branches.Admin;
using Marseilia.Domain.Branches;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;
using Shouldly;

namespace Marseilia.Application.Tests;

public sealed class BranchAdminHandlerTests
{
    private sealed class FakeBranchRepository : IBranchRepository
    {
        public List<Branch> Rows { get; } = [];

        public Task<IReadOnlyList<Branch>> GetPublishedAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Branch>>(Rows.Where(b => b.IsPublished).ToList());

        public Task<IReadOnlyList<Branch>> ListAllAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Branch>>(Rows.ToList());

        public Task<Branch?> FindAsync(int id, CancellationToken cancellationToken) =>
            Task.FromResult(Rows.FirstOrDefault(b => b.Id == id));

        public Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken) =>
            Task.FromResult(Rows.Any(b => b.Slug == slug && (exceptId is null || b.Id != exceptId)));

        public void Add(Branch branch)
        {
            branch.Id = Rows.Count + 1;
            Rows.Add(branch);
        }
    }

    private sealed class Harness
    {
        public FakeBranchRepository Repo { get; } = new();
        public FakeUnitOfWork Uow { get; } = new();
        public FakeCurrentUser User { get; } = new()
        {
            UserId = 7,
            Permissions = new HashSet<string> { PermissionCodes.SettingsManage },
        };

        public CreateBranchHandler Create => new(Repo, Uow, new FakeClock(), User);
        public UpdateBranchHandler Update => new(Repo, Uow, new FakeClock(), User);
        public SetBranchPublishedHandler Publish => new(Repo, Uow, new FakeClock(), User);
        public ListBranchesAdminHandler List => new(Repo, User);
    }

    private static CreateBranchRequest Request(string slug = "alexandria", string? status = "Confirmed") =>
        new(slug, BranchKinds.Corporate, "الإسكندرية", "Alexandria", "17 شارع سوريا", "17 Syria St",
            "03 5414202", null, null, "03 5414205", "01001772467", 31.2m, 29.9m,
            "https://marseilia.com/ar/contact-us/", status, 1);

    [Fact]
    public async Task A_new_office_is_a_draft_until_someone_publishes_it()
    {
        var harness = new Harness();

        var result = await harness.Create.HandleAsync(Request(), CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        result.Value.IsPublished.ShouldBeFalse();
        result.Value.Slug.ShouldBe("alexandria");
        harness.Uow.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task A_second_office_cannot_take_a_slug_that_is_taken()
    {
        var harness = new Harness();
        await harness.Create.HandleAsync(Request(), CancellationToken.None);

        var result = await harness.Create.HandleAsync(Request(), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("duplicate");
    }

    [Fact]
    public async Task An_unverified_office_cannot_be_published()
    {
        var harness = new Harness();
        var created = await harness.Create.HandleAsync(Request(status: "Unverified"), CancellationToken.None);

        var result = await harness.Publish.HandleAsync(
            new SetBranchPublishedRequest(created.Value.Id, true), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("invalid_transition");
        harness.Repo.Rows[0].IsPublished.ShouldBeFalse();
    }

    [Fact]
    public async Task Withdrawing_an_office_is_never_blocked()
    {
        var harness = new Harness();
        var created = await harness.Create.HandleAsync(Request(status: "Unverified"), CancellationToken.None);
        harness.Repo.Rows[0].IsPublished = true;

        var result = await harness.Publish.HandleAsync(
            new SetBranchPublishedRequest(created.Value.Id, false), CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        harness.Repo.Rows[0].IsPublished.ShouldBeFalse();
    }

    [Fact]
    public async Task Editing_keeps_the_slug_and_records_the_verification_status()
    {
        var harness = new Harness();
        var created = await harness.Create.HandleAsync(Request(status: "Unverified"), CancellationToken.None);

        var result = await harness.Update.HandleAsync(
            new UpdateBranchRequest(created.Value.Id, BranchKinds.Corporate, "الإسكندرية", "Alexandria",
                "17 شارع سوريا", "17 Syria St", "03 5414202", null, null, "03 5414205", "01001772467",
                31.2m, 29.9m, "https://marseilia.com/ar/contact-us/", "Confirmed", 3),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        result.Value.Slug.ShouldBe("alexandria");
        result.Value.VerificationStatus.ShouldBe("Confirmed");
        result.Value.SortOrder.ShouldBe(3);
    }

    [Fact]
    public async Task Without_the_settings_permission_nothing_is_readable_or_writable()
    {
        var harness = new Harness();
        harness.User.Permissions = new HashSet<string>();

        (await harness.List.HandleAsync(new ListBranchesAdminQuery(), CancellationToken.None))
            .Error.Code.ShouldBe("forbidden");
        (await harness.Create.HandleAsync(Request(), CancellationToken.None))
            .Error.Code.ShouldBe("forbidden");
    }

    [Fact]
    public void A_coordinate_without_its_pair_is_refused_before_it_reaches_the_table()
    {
        var validator = new CreateBranchRequestValidator();

        var result = validator.Validate(Request() with { Latitude = 31.2m, Longitude = null });

        result.IsValid.ShouldBeFalse();
        result.Errors.ShouldContain(e => e.PropertyName.Contains("Latitude") || e.ErrorMessage.Contains("الإحداثيات"));
    }
}
