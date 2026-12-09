using Marseilia.Api.Auth;
using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Common.Models;
using Marseilia.Application.Features.Crm;
using Marseilia.Application.Features.Admin;
using Marseilia.Application.Features.Crm.Write;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers.Admin;

[ApiController]
[Route("api/v1/admin")]
[Authorize(Policy = Permissions.LeadsRead)]
[EnableRateLimiting("admin")]
public sealed class AdminLeadsController(
    IUseCaseHandler<LeadListQuery, PagedResult<LeadListItem>> leads,
    IUseCaseHandler<long, LeadDetailResponse> lead,
    IUseCaseHandler<FollowUpsQuery, IReadOnlyList<FollowUpItem>> followUps,
    IUseCaseHandler<InquiryListQuery, PagedResult<InquiryListItem>> inquiries,
    IUseCaseHandler<ReportsQuery, ReportsResponse> reports,
    IUseCaseHandler<CreateLeadRequest, LeadDetailResponse> createLead,
    IUseCaseHandler<LogActivityRequest, long> logActivity,
    IUseCaseHandler<ChangeLeadStageRequest, LeadDetailResponse> changeStage,
    IUseCaseHandler<CreateTaskRequest, LeadTaskItem> createTask,
    IUseCaseHandler<CompleteTaskRequest, bool> completeTask,
    IUseCaseHandler<ScheduleViewingRequest, long> scheduleViewing,
    IUseCaseHandler<bool, IReadOnlyList<AgentOption>> agents) : ControllerBase
{
    /// <summary>Creates the contact if the phone is new, then the lead.</summary>
    [HttpPost("leads")]
    [Authorize(Policy = Permissions.LeadsWrite)]
    [ProducesResponseType(typeof(LeadDetailResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<LeadDetailResponse>> Create(
        [FromBody] CreateLeadRequest request,
        CancellationToken cancellationToken)
    {
        var result = await createLead.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/leads/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    [HttpPost("leads/{id:long}/activities")]
    [Authorize(Policy = Permissions.LeadsWrite)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult> LogActivity(
        long id,
        [FromBody] LogActivityBody body,
        CancellationToken cancellationToken)
    {
        var request = new LogActivityRequest(id, body.Kind, body.Direction, body.Body, body.OccurredAtUtc);
        var result = await logActivity.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/leads/{id}/activities/{result.Value}", new { id = result.Value })
            : this.ToProblem(result.Error);
    }

    /// <summary>Refusals are 409 for a wrong transition and 422 for a missing lost reason.</summary>
    [HttpPatch("leads/{id:long}/stage")]
    [Authorize(Policy = Permissions.LeadsWrite)]
    [ProducesResponseType(typeof(LeadDetailResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<LeadDetailResponse>> ChangeStage(
        long id,
        [FromBody] ChangeStageBody body,
        CancellationToken cancellationToken)
    {
        var rowVersion = Request.Headers.IfMatch.FirstOrDefault()?.Trim('"') ?? string.Empty;
        var request = new ChangeLeadStageRequest(id, body.Stage, body.LostReason, body.Note, rowVersion);
        var result = await changeStage.HandleAsync(request, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpPost("tasks")]
    [Authorize(Policy = Permissions.LeadsWrite)]
    [ProducesResponseType(typeof(LeadTaskItem), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<LeadTaskItem>> CreateTask(
        [FromBody] CreateTaskRequest request,
        CancellationToken cancellationToken)
    {
        var result = await createTask.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/tasks/{result.Value.Id}", result.Value)
            : this.ToProblem(result.Error);
    }

    [HttpPatch("tasks/{id:long}")]
    [Authorize(Policy = Permissions.LeadsWrite)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CompleteTask(
        long id,
        [FromBody] CompleteTaskBody body,
        CancellationToken cancellationToken)
    {
        var result = await completeTask.HandleAsync(new CompleteTaskRequest(id, body.Status, body.SnoozeReason), cancellationToken);
        return result.IsSuccess ? NoContent() : this.ToProblem(result.Error);
    }

    /// <summary>A viewing always creates its follow-up task in the same transaction.</summary>
    [HttpPost("viewings")]
    [Authorize(Policy = Permissions.LeadsWrite)]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> ScheduleViewing(
        [FromBody] ScheduleViewingRequest request,
        CancellationToken cancellationToken)
    {
        var result = await scheduleViewing.HandleAsync(request, cancellationToken);
        return result.IsSuccess
            ? Created($"/api/v1/admin/viewings/{result.Value}", new { id = result.Value })
            : this.ToProblem(result.Error);
    }

    /// <summary>The agents an assignment can point at. Ids the write forms post come from here.</summary>
    [HttpGet("agents")]
    [ProducesResponseType(typeof(IReadOnlyList<AgentOption>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<AgentOption>>> Agents(CancellationToken cancellationToken)
    {
        var result = await agents.HandleAsync(true, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("leads")]
    [ProducesResponseType(typeof(PagedResult<LeadListItem>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<LeadListItem>>> List(
        [FromQuery] string? stage,
        [FromQuery] string? source,
        [FromQuery] string? q,
        [FromQuery] int? agentId,
        [FromQuery] bool onlyOpen = true,
        [FromQuery] string sort = "newest",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        CancellationToken cancellationToken = default)
    {
        var query = new LeadListQuery
        {
            Stage = stage,
            Source = source,
            Q = q,
            AssignedAgentId = agentId,
            OnlyOpen = onlyOpen,
            Sort = sort,
            Page = page,
            PageSize = pageSize,
        };
        var result = await leads.HandleAsync(query, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("leads/{id:long}")]
    [ProducesResponseType(typeof(LeadDetailResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<LeadDetailResponse>> Detail(long id, CancellationToken cancellationToken)
    {
        var result = await lead.HandleAsync(id, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    /// <summary>Everything due between now and the end of the window, overdue included.</summary>
    [HttpGet("follow-ups")]
    [ProducesResponseType(typeof(IReadOnlyList<FollowUpItem>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<FollowUpItem>>> FollowUps(
        [FromQuery] int days = 1,
        [FromQuery] int? agentId = null,
        CancellationToken cancellationToken = default)
    {
        var window = Math.Clamp(days, 1, 30);
        var query = new FollowUpsQuery(DateTimeOffset.UtcNow.AddDays(-30), DateTimeOffset.UtcNow.AddDays(window), agentId);
        var result = await followUps.HandleAsync(query, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("inquiries")]
    [ProducesResponseType(typeof(PagedResult<InquiryListItem>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PagedResult<InquiryListItem>>> Inquiries(
        [FromQuery] string? q,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        CancellationToken cancellationToken = default)
    {
        var result = await inquiries.HandleAsync(new InquiryListQuery { Q = q, Page = page, PageSize = pageSize }, cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    [HttpGet("reports")]
    [Authorize(Policy = Permissions.ReportsRead)]
    [ProducesResponseType(typeof(ReportsResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<ReportsResponse>> Reports(CancellationToken cancellationToken)
    {
        var result = await reports.HandleAsync(new ReportsQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }
}

public sealed record LogActivityBody(string Kind, string? Direction, string Body, DateTimeOffset? OccurredAtUtc);

public sealed record ChangeStageBody(string Stage, string? LostReason, string? Note);

public sealed record CompleteTaskBody(string Status, string? SnoozeReason);
