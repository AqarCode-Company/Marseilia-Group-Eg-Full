using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Common.ValueObjects;
using Marseilia.Domain.Crm;

namespace Marseilia.Application.Features.Crm.Write;

/// <summary>
/// The CRM write side. Every command that touches a lead also writes an activity row:
/// a stage that changed with no trace of who changed it is how a pipeline becomes a rumour.
/// </summary>
public sealed record CreateLeadRequest(
    string FullName,
    string Phone,
    string? Email,
    string Intent,
    string? Source,
    string? SourceDetail,
    long? PropertyId,
    decimal? BudgetMin,
    decimal? BudgetMax,
    byte? BedroomsWanted,
    string? Requirements,
    int? AssignedAgentId);

public sealed record LogActivityRequest(
    long LeadId,
    string Kind,
    string? Direction,
    string Body,
    DateTimeOffset? OccurredAtUtc);

public sealed record ChangeLeadStageRequest(
    long LeadId,
    string Stage,
    string? LostReason,
    string? Note,
    string? RowVersion);

public sealed record CreateTaskRequest(
    long? LeadId,
    long? PropertyId,
    int AssignedAgentId,
    string Type,
    string Title,
    DateTimeOffset DueAtUtc);

public sealed record CompleteTaskRequest(long TaskId, string Status, string? SnoozeReason);

public sealed record ScheduleViewingRequest(long LeadId, long PropertyId, DateTimeOffset ScheduledAtUtc, int AgentId);

public sealed class CreateLeadHandler(
    IContactRepository contacts,
    ICrmWriteRepository crm,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<CreateLeadRequest, LeadDetailResponse>
{
    public async Task<Result<LeadDetailResponse>> HandleAsync(CreateLeadRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.FullName))
        {
            return Result<LeadDetailResponse>.Failure(Error.Validation("fullName", "اكتب اسم العميل"));
        }

        var phone = PhoneNumber.Create(request.Phone);
        if (phone.IsFailure)
        {
            return Result<LeadDetailResponse>.Failure(phone.Error);
        }

        var intent = ParseIntent(request.Intent);
        var now = clock.UtcNow;

        var contact = await contacts.FindByPhoneAsync(phone.Value.E164, cancellationToken);
        if (contact is null)
        {
            contact = Contact.Create(
                request.FullName,
                request.Phone,
                phone.Value,
                request.Email,
                now,
                currentUser.UserId);
            await contacts.AddAsync(contact, cancellationToken);
        }

        var lead = Lead.Create(
            contact.Id,
            intent,
            sourceId: null,
            request.SourceDetail ?? request.Source ?? "walk_in",
            now,
            currentUser.UserId,
            request.PropertyId,
            request.AssignedAgentId);
        lead.AttachContact(contact);

        lead.SetRequirements(
            request.BudgetMin,
            request.BudgetMax,
            request.BedroomsWanted,
            areaMinSqm: null,
            preferredLocationIds: null,
            timeline: null,
            request.Requirements);

        await crm.AddLeadAsync(lead, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<LeadDetailResponse>.Success(new LeadDetailResponse
        {
            Id = lead.Id,
            Reference = $"L-{lead.Id:D5}",
            ContactName = contact.FullName,
            Phone = contact.PhoneE164,
            Email = contact.Email,
            Stage = lead.Stage.ToCode(),
            Intent = lead.Intent.ToCode(),
            Source = lead.SourceDetail ?? "walk_in",
            SourceDetail = lead.SourceDetail,
            Requirements = lead.Requirements,
            BudgetMin = lead.BudgetMin,
            BudgetMax = lead.BudgetMax,
            BedroomsWanted = lead.BedroomsWanted,
            PropertyReference = null,
            AssignedAgentName = null,
            NextActionAtUtc = lead.NextActionAtUtc,
            CreatedAtUtc = lead.CreatedAtUtc,
            FirstResponseAtUtc = null,
            ConsentRecorded = contact.ConsentAtUtc is not null,
            Activities = [],
            OpenTasks = [],
        });
    }

    private static LeadIntent ParseIntent(string? code) => code switch
    {
        "rent" => LeadIntent.Rent,
        "sell" => LeadIntent.Sell,
        "invest" => LeadIntent.Invest,
        "other" => LeadIntent.Other,
        _ => LeadIntent.Buy,
    };
}

public sealed class LogActivityHandler(
    ICrmWriteRepository crm,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<LogActivityRequest, long>
{
    public async Task<Result<long>> HandleAsync(LogActivityRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Body))
        {
            return Result<long>.Failure(Error.Validation("body", "اكتب ملخص المكالمة أو الملاحظة"));
        }

        var lead = await crm.GetLeadAsync(request.LeadId, cancellationToken);
        if (lead is null)
        {
            return Result<long>.Failure(Error.NotFound("الطلب غير موجود"));
        }

        var now = clock.UtcNow;
        var occurredAt = request.OccurredAtUtc ?? now;
        var kind = ParseKind(request.Kind);

        var activity = new Activity
        {
            LeadId = lead.Id,
            ContactId = lead.ContactId,
            PropertyId = lead.PropertyId,
            Kind = kind,
            Direction = request.Direction,
            Body = request.Body.Trim(),
            OccurredAtUtc = occurredAt,
            CreatedAtUtc = now,
            CreatedByUserId = currentUser.UserId,
        };

        await crm.AddActivityAsync(activity, cancellationToken);

        // The first real contact is what the response-time report measures.
        if (kind is ActivityKind.Call or ActivityKind.WhatsApp or ActivityKind.Meeting)
        {
            lead.RecordFirstResponse(occurredAt);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<long>.Success(activity.Id);
    }

    private static ActivityKind ParseKind(string? code) => code switch
    {
        "whatsapp" => ActivityKind.WhatsApp,
        "meeting" => ActivityKind.Meeting,
        "email" => ActivityKind.Email,
        "viewing" => ActivityKind.Viewing,
        "system" => ActivityKind.System,
        "note" => ActivityKind.Note,
        _ => ActivityKind.Call,
    };
}

public sealed class ChangeLeadStageHandler(
    ICrmWriteRepository crm,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<ChangeLeadStageRequest, LeadDetailResponse>
{
    public async Task<Result<LeadDetailResponse>> HandleAsync(
        ChangeLeadStageRequest request,
        CancellationToken cancellationToken)
    {
        var lead = await crm.GetLeadAsync(request.LeadId, cancellationToken);
        if (lead is null)
        {
            return Result<LeadDetailResponse>.Failure(Error.NotFound("الطلب غير موجود"));
        }

        if (!string.IsNullOrWhiteSpace(request.RowVersion) &&
            Convert.ToBase64String(lead.RowVersion) != request.RowVersion)
        {
            return Result<LeadDetailResponse>.Failure(
                Error.Conflict("concurrency", "الطلب اتعدّل من حد تاني. حدّث الصفحة وجرّب تاني."));
        }

        var next = CrmEnumCodes.StageFromCode(request.Stage);
        var lostReason = CrmEnumCodes.LostReasonFromCode(request.LostReason);
        var now = clock.UtcNow;

        var changed = lead.ChangeStage(next, lostReason, request.Note, now, currentUser.UserId);
        if (changed.IsFailure)
        {
            return Result<LeadDetailResponse>.Failure(changed.Error);
        }

        await crm.AddActivityAsync(new Activity
        {
            LeadId = lead.Id,
            ContactId = lead.ContactId,
            PropertyId = lead.PropertyId,
            Kind = ActivityKind.System,
            Body = $"المرحلة اتغيرت إلى {next.ToCode()}" + (string.IsNullOrWhiteSpace(request.Note) ? string.Empty : $": {request.Note}"),
            OccurredAtUtc = now,
            CreatedAtUtc = now,
            CreatedByUserId = currentUser.UserId,
        }, cancellationToken);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<LeadDetailResponse>.Success(new LeadDetailResponse
        {
            Id = lead.Id,
            Reference = $"L-{lead.Id:D5}",
            Stage = lead.Stage.ToCode(),
            Intent = lead.Intent.ToCode(),
            NextActionAtUtc = lead.NextActionAtUtc,
            CreatedAtUtc = lead.CreatedAtUtc,
            FirstResponseAtUtc = lead.FirstResponseAtUtc,
        });
    }
}

public sealed class CreateTaskHandler(
    ICrmWriteRepository crm,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<CreateTaskRequest, LeadTaskItem>
{
    public async Task<Result<LeadTaskItem>> HandleAsync(CreateTaskRequest request, CancellationToken cancellationToken)
    {
        var type = ParseType(request.Type);
        var now = clock.UtcNow;

        var task = CrmTask.Create(
            request.AssignedAgentId,
            type,
            request.Title,
            request.DueAtUtc,
            now,
            currentUser.UserId,
            request.LeadId,
            request.PropertyId);

        if (task.IsFailure)
        {
            return Result<LeadTaskItem>.Failure(task.Error);
        }

        await crm.AddTaskAsync(task.Value, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<LeadTaskItem>.Success(new LeadTaskItem(
            task.Value.Id,
            type.ToString().ToLowerInvariant(),
            task.Value.Title,
            task.Value.DueAtUtc,
            task.Value.Status.ToString().ToLowerInvariant()));
    }

    private static TaskType ParseType(string? code) => code switch
    {
        "whatsapp" => TaskType.WhatsApp,
        "meeting" => TaskType.Meeting,
        "viewing" => TaskType.Viewing,
        "follow_up" => TaskType.FollowUp,
        "document" => TaskType.Document,
        "other" => TaskType.Other,
        _ => TaskType.Call,
    };
}

public sealed class CompleteTaskHandler(
    ICrmWriteRepository crm,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<CompleteTaskRequest, bool>
{
    public async Task<Result<bool>> HandleAsync(CompleteTaskRequest request, CancellationToken cancellationToken)
    {
        var task = await crm.GetTaskAsync(request.TaskId, cancellationToken);
        if (task is null)
        {
            return Result<bool>.Failure(Error.NotFound("المهمة غير موجودة"));
        }

        var now = clock.UtcNow;
        var result = request.Status == "snoozed" && request.SnoozeReason is not null
            ? task.Snooze(task.DueAtUtc.AddDays(1), request.SnoozeReason, now, currentUser.UserId)
            : task.Complete(now, currentUser.UserId);

        if (result.IsFailure)
        {
            return Result<bool>.Failure(result.Error);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }
}

public sealed class ScheduleViewingHandler(
    ICrmWriteRepository crm,
    IPropertyRepository properties,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<ScheduleViewingRequest, long>
{
    public async Task<Result<long>> HandleAsync(ScheduleViewingRequest request, CancellationToken cancellationToken)
    {
        var lead = await crm.GetLeadAsync(request.LeadId, cancellationToken);
        if (lead is null)
        {
            return Result<long>.Failure(Error.NotFound("الطلب غير موجود"));
        }

        // The property is a foreign key: without this check a wrong id becomes a 500 with a
        // database message in it, and the office reads that as "the system is broken".
        var property = await properties.GetForUpdateAsync(request.PropertyId, cancellationToken);
        if (property is null)
        {
            return Result<long>.Failure(Error.NotFound("العقار غير موجود. اختار عقار من القائمة."));
        }

        var now = clock.UtcNow;
        if (request.ScheduledAtUtc < now)
        {
            return Result<long>.Failure(Error.Validation("scheduledAtUtc", "ميعاد المعاينة لازم يكون في المستقبل"));
        }

        var viewing = new Viewing
        {
            LeadId = request.LeadId,
            PropertyId = request.PropertyId,
            AgentId = request.AgentId,
            ScheduledAtUtc = request.ScheduledAtUtc,
            Outcome = ViewingOutcome.Scheduled,
            CreatedAtUtc = now,
            CreatedByUserId = currentUser.UserId,
        };

        await crm.AddViewingAsync(viewing, cancellationToken);

        // A viewing without a task is a viewing the office forgets.
        var task = CrmTask.Create(
            request.AgentId,
            TaskType.Viewing,
            $"معاينة العقار رقم {request.PropertyId}",
            request.ScheduledAtUtc,
            now,
            currentUser.UserId,
            request.LeadId,
            request.PropertyId);

        if (task.IsFailure)
        {
            return Result<long>.Failure(task.Error);
        }

        await crm.AddTaskAsync(task.Value, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<long>.Success(viewing.Id);
    }
}
