using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Projects.Admin;
using Marseilia.Domain.Identity;
using Marseilia.Domain.Reference;
using Shouldly;

namespace Marseilia.Application.Tests;

public sealed class ProjectAdminHandlerTests
{
    private sealed class FakeProjectRepository : IProjectRepository
    {
        public List<Project> Rows { get; } = [];

        public List<NamedOption> Locations { get; } =
        [
            new(1, "الإسكندرية", "Alexandria"),
            new(2, "الشيخ زايد", "Sheikh Zayed"),
        ];

        public List<NamedOption> Developers { get; } = [new(5, "مرسيليا جروب", "Marseilia Group")];

        public Task<IReadOnlyList<ProjectListRow>> GetPublishedAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<ProjectListRow>>([]);

        public Task<ProjectListRow?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken) =>
            Task.FromResult<ProjectListRow?>(null);

        public Task<IReadOnlyList<Project>> ListAllAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Project>>(Rows.ToList());

        public Task<Project?> FindAsync(int id, CancellationToken cancellationToken) =>
            Task.FromResult(Rows.FirstOrDefault(p => p.Id == id));

        public Task<bool> SlugExistsAsync(string slug, int? exceptId, CancellationToken cancellationToken) =>
            Task.FromResult(Rows.Any(p => p.Slug == slug && (exceptId is null || p.Id != exceptId)));

        public void Add(Project project)
        {
            EntityIds.Assign(project, Rows.Count + 1);
            Rows.Add(project);
        }

        public Task<IReadOnlyList<NamedOption>> ListLocationOptionsAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<NamedOption>>(Locations);

        public Task<IReadOnlyList<NamedOption>> ListDeveloperOptionsAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<NamedOption>>(Developers);
    }

    private sealed class Harness
    {
        public FakeProjectRepository Repo { get; } = new();
        public FakeUnitOfWork Uow { get; } = new();
        public FakeCurrentUser User { get; } = new()
        {
            UserId = 7,
            Permissions = new HashSet<string> { PermissionCodes.SettingsManage },
        };

        public CreateProjectHandler Create => new(Repo, Uow, new FakeClock(), User);
        public UpdateProjectHandler Update => new(Repo, Uow, new FakeClock(), User);
        public SetProjectPublishedHandler Publish => new(Repo, Uow, new FakeClock(), User);
        public ListProjectsAdminHandler List => new(Repo, User);
        public GetProjectOptionsHandler Options => new(Repo, User);
    }

    private static CreateProjectRequest Request(
        string slug = "grand-view", string? status = "ready", string? verification = "Probable", int? locationId = 1) =>
        new(slug, "جراند فيو", "Grand View", "مشروع سكني", "A residential project", locationId, 5,
            new DateOnly(2027, 6, 30), status, verification);

    [Fact]
    public async Task A_new_project_is_a_draft_until_someone_publishes_it()
    {
        var harness = new Harness();

        var result = await harness.Create.HandleAsync(Request(), CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        result.Value.IsPublished.ShouldBeFalse();
        result.Value.Slug.ShouldBe("grand-view");
        result.Value.LocationNameAr.ShouldBe("الإسكندرية");
        result.Value.DeveloperNameEn.ShouldBe("Marseilia Group");
        result.Value.Status.ShouldBe("ready");
        harness.Uow.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task An_unverified_project_cannot_be_published()
    {
        var harness = new Harness();
        var created = await harness.Create.HandleAsync(Request(verification: "Unverified"), CancellationToken.None);

        var result = await harness.Publish.HandleAsync(
            new SetProjectPublishedRequest(created.Value.Id, true), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("invalid_transition");
        harness.Repo.Rows[0].IsPublished.ShouldBeFalse();
    }

    [Fact]
    public async Task A_verified_project_publishes_and_withdraws()
    {
        var harness = new Harness();
        var created = await harness.Create.HandleAsync(Request(), CancellationToken.None);

        var published = await harness.Publish.HandleAsync(
            new SetProjectPublishedRequest(created.Value.Id, true), CancellationToken.None);
        published.IsSuccess.ShouldBeTrue();
        published.Value.IsPublished.ShouldBeTrue();

        var withdrawn = await harness.Publish.HandleAsync(
            new SetProjectPublishedRequest(created.Value.Id, false), CancellationToken.None);
        withdrawn.IsSuccess.ShouldBeTrue();
        withdrawn.Value.IsPublished.ShouldBeFalse();
    }

    [Fact]
    public async Task A_second_project_cannot_take_a_slug_that_is_taken()
    {
        var harness = new Harness();
        await harness.Create.HandleAsync(Request(), CancellationToken.None);

        var result = await harness.Create.HandleAsync(Request(), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("duplicate");
    }

    [Fact]
    public async Task A_location_that_does_not_exist_is_refused_rather_than_stored()
    {
        var harness = new Harness();

        var result = await harness.Create.HandleAsync(Request(locationId: 99), CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("validation_failed");
        harness.Repo.Rows.ShouldBeEmpty();
    }

    [Fact]
    public async Task Editing_keeps_the_slug_and_records_the_verification_status()
    {
        var harness = new Harness();
        var created = await harness.Create.HandleAsync(Request(verification: "Unverified"), CancellationToken.None);

        var result = await harness.Update.HandleAsync(
            new UpdateProjectRequest(created.Value.Id, "جراند فيو", "Grand View", "مشروع سكني",
                "A residential project", 2, null, null, "under_construction", "Confirmed"),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        result.Value.Slug.ShouldBe("grand-view");
        result.Value.LocationNameEn.ShouldBe("Sheikh Zayed");
        result.Value.DeveloperId.ShouldBeNull();
        result.Value.Status.ShouldBe("under_construction");
        result.Value.VerificationStatus.ShouldBe("Confirmed");
        result.Value.DescriptionEn.ShouldBe("A residential project");
    }

    [Fact]
    public async Task The_editor_gets_both_pickers_in_one_answer()
    {
        var harness = new Harness();

        var result = await harness.Options.HandleAsync(new GetProjectOptionsQuery(), CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        result.Value.Locations.Count.ShouldBe(2);
        result.Value.Developers.Single().NameAr.ShouldBe("مرسيليا جروب");
    }

    [Fact]
    public async Task Without_the_settings_permission_nothing_is_readable_or_writable()
    {
        var harness = new Harness();
        harness.User.Permissions = new HashSet<string>();

        (await harness.List.HandleAsync(new ListProjectsAdminQuery(), CancellationToken.None))
            .Error.Code.ShouldBe("forbidden");
        (await harness.Options.HandleAsync(new GetProjectOptionsQuery(), CancellationToken.None))
            .Error.Code.ShouldBe("forbidden");
        (await harness.Create.HandleAsync(Request(), CancellationToken.None))
            .Error.Code.ShouldBe("forbidden");
    }

    [Fact]
    public void A_status_outside_the_catalogue_codes_never_reaches_the_column()
    {
        var validator = new CreateProjectRequestValidator();

        validator.Validate(Request(status: "sold_out")).IsValid.ShouldBeFalse();
        validator.Validate(Request(status: null)).IsValid.ShouldBeTrue();
    }
}
