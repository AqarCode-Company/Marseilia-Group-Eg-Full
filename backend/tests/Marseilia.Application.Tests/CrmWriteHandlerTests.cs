using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Crm.Write;
using Marseilia.Domain.Crm;
using Marseilia.Domain.Properties;
using Shouldly;

namespace Marseilia.Application.Tests;

/// <summary>
/// The CRM write paths: the half of the dashboard that changes rows rather than reading them.
/// Each test pins one rule the office depends on - a stage cannot go to lost without a reason,
/// a viewing always leaves a task behind, the first real contact is what the response-time
/// report measures - because a write path that breaks quietly costs a customer, not a pixel.
/// </summary>
public sealed class CrmWriteHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    /// <summary>
    /// The identity column decides the contact's id, so at the moment the lead is built that id is
    /// still 0. What makes the two rows land in the right order is the lead holding the contact
    /// itself: the persistence layer then writes the contact first and fills the foreign key from
    /// the row it just created. Without it the insert reaches SQL Server as ContactId = 0 and the
    /// foreign key refuses it, which is exactly what happened on the live dashboard.
    /// </summary>
    [Fact]
    public async Task CreateLead_OnANewPhone_HandsTheContactItselfToTheLead()
    {
        var harness = new Harness();

        var result = await harness.CreateLead.HandleAsync(
            new CreateLeadRequest(
                "سيد إبراهيم",
                "+201000000001",
                null,
                "buy",
                "walk_in",
                null,
                PropertyId: null,
                BudgetMin: null,
                BudgetMax: null,
                BedroomsWanted: null,
                Requirements: null,
                AssignedAgentId: null),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        var contact = harness.Contacts.Added.Single();
        var lead = harness.Crm.AddedLeads.Single();

        lead.Contact.ShouldBeSameAs(contact);
    }

    /// <summary>
    /// A failed save must reach the caller rather than looking like a created lead. Both rows go in
    /// on one save, so the database commits them together or writes neither.
    /// </summary>
    [Fact]
    public async Task CreateLead_WhenTheSaveFails_DoesNotReportSuccess()
    {
        var harness = new Harness();
        harness.UnitOfWork.FailWith = new InvalidOperationException("FK_Leads_Contacts");

        await Should.ThrowAsync<InvalidOperationException>(() =>
            harness.CreateLead.HandleAsync(
                new CreateLeadRequest(
                    "سيد إبراهيم",
                    "+201000000001",
                    null,
                    "buy",
                    "walk_in",
                    null,
                    PropertyId: null,
                    BudgetMin: null,
                    BudgetMax: null,
                    BedroomsWanted: null,
                    Requirements: null,
                    AssignedAgentId: null),
                CancellationToken.None));

        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task CreateLead_OnANewPhone_CreatesTheContactAndTheLeadWithTheRequirements()
    {
        var harness = new Harness();

        var result = await harness.CreateLead.HandleAsync(
            new CreateLeadRequest(
                "سيد إبراهيم",
                "+201000000001",
                null,
                "buy",
                "website_form",
                "صفحة عقار",
                PropertyId: null,
                BudgetMin: 1_500_000m,
                BudgetMax: 2_000_000m,
                BedroomsWanted: 3,
                Requirements: "شقة ٣ غرف في حي الشرق",
                AssignedAgentId: null),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        harness.Contacts.Added.Count.ShouldBe(1);
        harness.Crm.AddedLeads.Count.ShouldBe(1);

        var lead = harness.Crm.AddedLeads[0];
        lead.Stage.ShouldBe(LeadStage.New);
        lead.Intent.ShouldBe(LeadIntent.Buy);
        lead.BudgetMax.ShouldBe(2_000_000m);
        lead.BedroomsWanted.ShouldBe((byte)3);
        lead.Requirements.ShouldBe("شقة ٣ غرف في حي الشرق");
        lead.SourceDetail.ShouldBe("صفحة عقار");
        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task CreateLead_WithNoName_IsRefusedBeforeAnythingIsSaved()
    {
        var harness = new Harness();

        var result = await harness.CreateLead.HandleAsync(
            new CreateLeadRequest("  ", "+201000000001", null, "buy", null, null, null, null, null, null, null, null),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        harness.Crm.AddedLeads.ShouldBeEmpty();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task CreateLead_WithAPhoneThatIsNotAPhone_IsRefused()
    {
        var harness = new Harness();

        var result = await harness.CreateLead.HandleAsync(
            new CreateLeadRequest("سيد إبراهيم", "0123", null, "buy", null, null, null, null, null, null, null, null),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        harness.Contacts.Added.ShouldBeEmpty();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task LogActivity_WithAnEmptyBody_IsRefusedSoTheTimelineStaysReadable()
    {
        var harness = new Harness();
        harness.Crm.Leads.Add(harness.NewLead());

        var result = await harness.LogActivity.HandleAsync(
            new LogActivityRequest(1, "call", "outbound", "   ", null),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        harness.Crm.AddedActivities.ShouldBeEmpty();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task LogActivity_OnTheFirstCall_RecordsTheFirstResponseTime()
    {
        var harness = new Harness();
        var lead = harness.NewLead();
        harness.Crm.Leads.Add(lead);
        lead.FirstResponseAtUtc.ShouldBeNull();

        var result = await harness.LogActivity.HandleAsync(
            new LogActivityRequest(lead.Id, "call", "outbound", "اتصلت، طلب معاينة", null),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        lead.FirstResponseAtUtc.ShouldBe(Now);
        harness.Crm.AddedActivities.Count.ShouldBe(1);
        harness.Crm.AddedActivities[0].Kind.ShouldBe(ActivityKind.Call);
        harness.Crm.AddedActivities[0].Body.ShouldBe("اتصلت، طلب معاينة");
        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task LogActivity_OnANote_DoesNotCountAsTheFirstResponse()
    {
        var harness = new Harness();
        var lead = harness.NewLead();
        harness.Crm.Leads.Add(lead);

        await harness.LogActivity.HandleAsync(
            new LogActivityRequest(lead.Id, "note", null, "ملاحظة داخلية", null),
            CancellationToken.None);

        lead.FirstResponseAtUtc.ShouldBeNull();
        harness.Crm.AddedActivities[0].Kind.ShouldBe(ActivityKind.Note);
    }

    [Fact]
    public async Task LogActivity_OnAMissingLead_IsNotFound()
    {
        var harness = new Harness();

        var result = await harness.LogActivity.HandleAsync(
            new LogActivityRequest(404, "call", "outbound", "اتصال", null),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("not_found");
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task ChangeStage_ToLostWithoutAReason_IsRefused()
    {
        var harness = new Harness();
        var lead = harness.NewLead();
        harness.Crm.Leads.Add(lead);

        var result = await harness.ChangeStage.HandleAsync(
            new ChangeLeadStageRequest(lead.Id, "lost", LostReason: null, Note: null, RowVersion: null),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        lead.Stage.ShouldBe(LeadStage.New);
        harness.Crm.AddedActivities.ShouldBeEmpty();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task ChangeStage_ToLostWithAReason_ClosesTheLeadAndWritesTheTrace()
    {
        var harness = new Harness();
        var lead = harness.NewLead();
        harness.Crm.Leads.Add(lead);

        var result = await harness.ChangeStage.HandleAsync(
            new ChangeLeadStageRequest(lead.Id, "lost", "price_too_high", "السعر فوق ميزانيته", null),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        lead.Stage.ShouldBe(LeadStage.Lost);
        lead.LostReasonCode.ShouldBe(LostReason.PriceTooHigh);
        lead.ClosedAtUtc.ShouldBe(Now);
        harness.Crm.AddedActivities.Count.ShouldBe(1);
        harness.Crm.AddedActivities[0].Kind.ShouldBe(ActivityKind.System);
        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task ChangeStage_WithAStaleRowVersion_IsAConflictSoTwoPeopleDoNotOverwriteEachOther()
    {
        var harness = new Harness();
        var lead = harness.NewLead();
        lead.RowVersion = [1, 2, 3];
        harness.Crm.Leads.Add(lead);

        var result = await harness.ChangeStage.HandleAsync(
            new ChangeLeadStageRequest(lead.Id, "contacted", null, null, Convert.ToBase64String([9, 9, 9])),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("concurrency");
        lead.Stage.ShouldBe(LeadStage.New);
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task CreateTask_WithALead_AddsTheTaskAndSavesOnce()
    {
        var harness = new Harness();

        var result = await harness.CreateTask.HandleAsync(
            new CreateTaskRequest(1, null, 2, "call", "متابعة المكالمة", Now.AddHours(2)),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        harness.Crm.AddedTasks.Count.ShouldBe(1);
        harness.Crm.AddedTasks[0].Title.ShouldBe("متابعة المكالمة");
        harness.Crm.AddedTasks[0].Type.ShouldBe(TaskType.Call);
        harness.Crm.AddedTasks[0].LeadId.ShouldBe(1);
        harness.Crm.AddedTasks[0].DueAtUtc.ShouldBe(Now.AddHours(2));
        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task CreateTask_WithNoTitle_IsRefused()
    {
        var harness = new Harness();

        var result = await harness.CreateTask.HandleAsync(
            new CreateTaskRequest(1, null, 2, "call", "   ", Now.AddHours(2)),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        harness.Crm.AddedTasks.ShouldBeEmpty();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task CompleteTask_WhenSnoozed_PushesTheDueDateADayAndKeepsTheReason()
    {
        var harness = new Harness();
        var task = harness.AddOpenTask(dueAt: Now.AddHours(-3));

        var result = await harness.CompleteTask.HandleAsync(
            new CompleteTaskRequest(task.Id, "snoozed", "العميل مسافر"),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        task.DueAtUtc.ShouldBe(Now.AddHours(-3).AddDays(1));
        task.SnoozeReason.ShouldBe("العميل مسافر");
        task.Status.ShouldBe(CrmTaskStatus.Open);
        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task CompleteTask_WhenDone_ClosesIt()
    {
        var harness = new Harness();
        var task = harness.AddOpenTask(dueAt: Now);

        var result = await harness.CompleteTask.HandleAsync(
            new CompleteTaskRequest(task.Id, "done", null),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        task.Status.ShouldBe(CrmTaskStatus.Done);
        task.CompletedAtUtc.ShouldBe(Now);
        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task CompleteTask_OnAMissingTask_IsNotFound()
    {
        var harness = new Harness();

        var result = await harness.CompleteTask.HandleAsync(
            new CompleteTaskRequest(404, "done", null),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("not_found");
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task ScheduleViewing_LeavesAFollowUpTaskSoNobodyForgetsTheAppointment()
    {
        var harness = new Harness();
        var lead = harness.NewLead();
        harness.Crm.Leads.Add(lead);
        var property = harness.AddProperty();
        var when = Now.AddDays(2);

        var result = await harness.ScheduleViewing.HandleAsync(
            new ScheduleViewingRequest(lead.Id, property.Id, when, 2),
            CancellationToken.None);

        result.IsSuccess.ShouldBeTrue();
        harness.Crm.AddedViewings.Count.ShouldBe(1);
        harness.Crm.AddedViewings[0].ScheduledAtUtc.ShouldBe(when);
        harness.Crm.AddedViewings[0].Outcome.ShouldBe(ViewingOutcome.Scheduled);

        harness.Crm.AddedTasks.Count.ShouldBe(1);
        harness.Crm.AddedTasks[0].Type.ShouldBe(TaskType.Viewing);
        harness.Crm.AddedTasks[0].LeadId.ShouldBe(lead.Id);
        harness.Crm.AddedTasks[0].DueAtUtc.ShouldBe(when);
        harness.UnitOfWork.SaveCount.ShouldBe(1);
    }

    [Fact]
    public async Task ScheduleViewing_InThePast_IsRefused()
    {
        var harness = new Harness();
        var lead = harness.NewLead();
        harness.Crm.Leads.Add(lead);
        var property = harness.AddProperty();

        var result = await harness.ScheduleViewing.HandleAsync(
            new ScheduleViewingRequest(lead.Id, property.Id, Now.AddHours(-1), 2),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        harness.Crm.AddedViewings.ShouldBeEmpty();
        harness.Crm.AddedTasks.ShouldBeEmpty();
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    [Fact]
    public async Task ScheduleViewing_OnAPropertyThatDoesNotExist_SaysSoInsteadOfFailingOnAForeignKey()
    {
        var harness = new Harness();
        var lead = harness.NewLead();
        harness.Crm.Leads.Add(lead);

        var result = await harness.ScheduleViewing.HandleAsync(
            new ScheduleViewingRequest(lead.Id, 999, Now.AddDays(1), 2),
            CancellationToken.None);

        result.IsFailure.ShouldBeTrue();
        result.Error.Code.ShouldBe("not_found");
        result.Error.Message.ShouldContain("العقار");
        harness.UnitOfWork.SaveCount.ShouldBe(0);
    }

    private sealed class Harness
    {
        public FakeCrmWriteRepository Crm { get; } = new();

        public FakeContactRepository Contacts { get; } = new();

        public FakePropertyRepository Properties { get; } = new();

        public FakeUnitOfWork UnitOfWork { get; } = new();

        public FakeClock Clock { get; } = new() { UtcNow = Now };

        public FakeCurrentUser User { get; } = new() { UserId = 7 };

        public CreateLeadHandler CreateLead => new(Contacts, Crm, UnitOfWork, Clock, User);

        public LogActivityHandler LogActivity => new(Crm, UnitOfWork, Clock, User);

        public ChangeLeadStageHandler ChangeStage => new(Crm, UnitOfWork, Clock, User);

        public CreateTaskHandler CreateTask => new(Crm, UnitOfWork, Clock, User);

        public CompleteTaskHandler CompleteTask => new(Crm, UnitOfWork, Clock, User);

        public ScheduleViewingHandler ScheduleViewing => new(Crm, Properties, UnitOfWork, Clock, User);

        public Lead NewLead()
        {
            // Id stays 0: the in-memory port matches on the id the handler was given, so a
            // single lead per test needs no database-generated key.
            return Lead.Create(1, LeadIntent.Buy, null, "walk_in", Now, 7);
        }

        public Property AddProperty()
        {
            var property = Property.CreateDraft("شقة بثلاث غرف", 1, ListingType.Sale, 1, "flat-1", Now, 7, "DL-1001");
            Properties.Properties.Add(property);
            return property;
        }

        public CrmTask AddOpenTask(DateTimeOffset dueAt)
        {
            var task = CrmTask.Create(2, TaskType.Call, "متابعة", dueAt, Now, 7, leadId: 1).Value;
            Crm.Tasks.Add(task);
            return task;
        }
    }

    /// <summary>
    /// The write-side port, held in memory: the handlers decide, the port stages. Nothing here
    /// talks to SQL Server, so these tests run everywhere the unit suite runs.
    /// </summary>
    private sealed class FakeCrmWriteRepository : ICrmWriteRepository
    {
        public List<Lead> Leads { get; } = [];

        public List<Lead> AddedLeads { get; } = [];

        public List<Activity> AddedActivities { get; } = [];

        public List<CrmTask> Tasks { get; } = [];

        public List<CrmTask> AddedTasks { get; } = [];

        public List<Viewing> AddedViewings { get; } = [];

        public Task<Lead?> GetLeadAsync(long id, CancellationToken cancellationToken) =>
            Task.FromResult(Leads.FirstOrDefault(lead => lead.Id == id));

        public Task<CrmTask?> GetTaskAsync(long id, CancellationToken cancellationToken) =>
            Task.FromResult(Tasks.FirstOrDefault(task => task.Id == id));

        public Task<Lead?> FindOpenLeadByContactAsync(long contactId, CancellationToken cancellationToken) =>
            Task.FromResult(Leads.FirstOrDefault(lead => lead.ContactId == contactId && !lead.IsClosed));

        public Task AddLeadAsync(Lead lead, CancellationToken cancellationToken)
        {
            AddedLeads.Add(lead);
            return Task.CompletedTask;
        }

        public Task AddActivityAsync(Activity activity, CancellationToken cancellationToken)
        {
            AddedActivities.Add(activity);
            return Task.CompletedTask;
        }

        public Task AddTaskAsync(CrmTask task, CancellationToken cancellationToken)
        {
            AddedTasks.Add(task);
            Tasks.Add(task);
            return Task.CompletedTask;
        }

        public Task AddViewingAsync(Viewing viewing, CancellationToken cancellationToken)
        {
            AddedViewings.Add(viewing);
            return Task.CompletedTask;
        }
    }
}
