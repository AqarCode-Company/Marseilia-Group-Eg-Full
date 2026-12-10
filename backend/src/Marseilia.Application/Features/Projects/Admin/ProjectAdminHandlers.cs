using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;
using Marseilia.Domain.Reference;

namespace Marseilia.Application.Features.Projects.Admin;

/// <summary>
/// The dashboard side of the project catalogue. Same permission as the branch directory and the
/// site's own content: this is the office's published information, not listing inventory.
/// </summary>
public sealed class ListProjectsAdminHandler(IProjectRepository projects, ICurrentUser currentUser)
    : IUseCaseHandler<ListProjectsAdminQuery, IReadOnlyList<ProjectAdminResponse>>
{
    public async Task<Result<IReadOnlyList<ProjectAdminResponse>>> HandleAsync(
        ListProjectsAdminQuery request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<IReadOnlyList<ProjectAdminResponse>>.Failure(Error.Forbidden());
        }

        var rows = await projects.ListAllAsync(cancellationToken);
        var locations = await projects.ListLocationOptionsAsync(cancellationToken);
        var developers = await projects.ListDeveloperOptionsAsync(cancellationToken);

        return Result<IReadOnlyList<ProjectAdminResponse>>.Success(
            rows.Select(p => ProjectAdminResponse.From(p, locations, developers)).ToList());
    }
}

public sealed class GetProjectAdminHandler(IProjectRepository projects, ICurrentUser currentUser)
    : IUseCaseHandler<GetProjectAdminQuery, ProjectAdminResponse>
{
    public async Task<Result<ProjectAdminResponse>> HandleAsync(
        GetProjectAdminQuery request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<ProjectAdminResponse>.Failure(Error.Forbidden());
        }

        var row = await projects.FindAsync(request.Id, cancellationToken);
        if (row is null)
        {
            return Result<ProjectAdminResponse>.Failure(Error.NotFound());
        }

        var locations = await projects.ListLocationOptionsAsync(cancellationToken);
        var developers = await projects.ListDeveloperOptionsAsync(cancellationToken);
        return Result<ProjectAdminResponse>.Success(ProjectAdminResponse.From(row, locations, developers));
    }
}

public sealed class GetProjectOptionsHandler(IProjectRepository projects, ICurrentUser currentUser)
    : IUseCaseHandler<GetProjectOptionsQuery, ProjectOptionsResponse>
{
    public async Task<Result<ProjectOptionsResponse>> HandleAsync(
        GetProjectOptionsQuery request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<ProjectOptionsResponse>.Failure(Error.Forbidden());
        }

        var locations = await projects.ListLocationOptionsAsync(cancellationToken);
        var developers = await projects.ListDeveloperOptionsAsync(cancellationToken);
        return Result<ProjectOptionsResponse>.Success(new ProjectOptionsResponse(locations, developers));
    }
}

public sealed class CreateProjectHandler(
    IProjectRepository projects,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<CreateProjectRequest, ProjectAdminResponse>
{
    public async Task<Result<ProjectAdminResponse>> HandleAsync(
        CreateProjectRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<ProjectAdminResponse>.Failure(Error.Forbidden());
        }

        var slug = request.Slug.Trim().ToLowerInvariant();
        if (await projects.SlugExistsAsync(slug, null, cancellationToken))
        {
            return Result<ProjectAdminResponse>.Failure(
                Error.Duplicate($"المشروع {slug} موجود بالفعل"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<ProjectAdminResponse>.Failure(codeRefusal);
        }

        var locations = await projects.ListLocationOptionsAsync(cancellationToken);
        var developers = await projects.ListDeveloperOptionsAsync(cancellationToken);
        if (Unknown(request.LocationId, locations) || Unknown(request.DeveloperId, developers))
        {
            return Result<ProjectAdminResponse>.Failure(
                Error.Validation("locationId", "المنطقة أو المطور المختار مش موجود"));
        }

        var project = new Project
        {
            Slug = slug,
            NameAr = request.NameAr.Trim(),
            NameEn = Blank(request.NameEn),
            DescriptionAr = Blank(request.DescriptionAr),
            DescriptionEn = Blank(request.DescriptionEn),
            LocationId = request.LocationId,
            DeveloperId = request.DeveloperId,
            DeliveryDate = request.DeliveryDate,
            Status = StatusFromCode(request.Status),
            VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus),
            IsPublished = false,
            CreatedAtUtc = clock.UtcNow,
            UpdatedAtUtc = clock.UtcNow,
        };

        projects.Add(project);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<ProjectAdminResponse>.Success(
            ProjectAdminResponse.From(project, locations, developers));
    }

    internal static string? Blank(string? v) => string.IsNullOrWhiteSpace(v) ? null : v.Trim();

    internal static bool Unknown(int? id, IReadOnlyList<NamedOption> options) =>
        id is { } value && options.All(o => o.Id != value);

    /// <summary>The catalogue's own status codes, mapped back to the enum the column stores.</summary>
    internal static ProjectStatus StatusFromCode(string? code) => code switch
    {
        "planned" => ProjectStatus.Planned,
        "under_construction" => ProjectStatus.UnderConstruction,
        "ready" => ProjectStatus.Ready,
        _ => ProjectStatus.Unverified,
    };
}

public sealed class UpdateProjectHandler(
    IProjectRepository projects,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<UpdateProjectRequest, ProjectAdminResponse>
{
    public async Task<Result<ProjectAdminResponse>> HandleAsync(
        UpdateProjectRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<ProjectAdminResponse>.Failure(Error.Forbidden());
        }

        var row = await projects.FindAsync(request.Id, cancellationToken);
        if (row is null)
        {
            return Result<ProjectAdminResponse>.Failure(Error.NotFound());
        }

        var locations = await projects.ListLocationOptionsAsync(cancellationToken);
        var developers = await projects.ListDeveloperOptionsAsync(cancellationToken);
        if (CreateProjectHandler.Unknown(request.LocationId, locations)
            || CreateProjectHandler.Unknown(request.DeveloperId, developers))
        {
            return Result<ProjectAdminResponse>.Failure(
                Error.Validation("locationId", "المنطقة أو المطور المختار مش موجود"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<ProjectAdminResponse>.Failure(codeRefusal);
        }

        row.NameAr = request.NameAr.Trim();
        row.NameEn = CreateProjectHandler.Blank(request.NameEn);
        row.DescriptionAr = CreateProjectHandler.Blank(request.DescriptionAr);
        row.DescriptionEn = CreateProjectHandler.Blank(request.DescriptionEn);
        row.LocationId = request.LocationId;
        row.DeveloperId = request.DeveloperId;
        row.DeliveryDate = request.DeliveryDate;
        row.Status = CreateProjectHandler.StatusFromCode(request.Status);
        row.VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus);
        row.UpdatedAtUtc = clock.UtcNow;

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<ProjectAdminResponse>.Success(ProjectAdminResponse.From(row, locations, developers));
    }
}

/// <summary>
/// Publishing goes through the entity's own guard, so the rule lives in one place: an unverified
/// project is never published. Withdrawing is always allowed, because taking something down should
/// never be blocked.
/// </summary>
public sealed class SetProjectPublishedHandler(
    IProjectRepository projects,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<SetProjectPublishedRequest, ProjectAdminResponse>
{
    public async Task<Result<ProjectAdminResponse>> HandleAsync(
        SetProjectPublishedRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<ProjectAdminResponse>.Failure(Error.Forbidden());
        }

        var row = await projects.FindAsync(request.Id, cancellationToken);
        if (row is null)
        {
            return Result<ProjectAdminResponse>.Failure(Error.NotFound());
        }

        if (request.Published)
        {
            var published = row.Publish();
            if (published.IsFailure)
            {
                return Result<ProjectAdminResponse>.Failure(published.Error);
            }
        }
        else
        {
            row.IsPublished = false;
        }

        row.UpdatedAtUtc = clock.UtcNow;
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var locations = await projects.ListLocationOptionsAsync(cancellationToken);
        var developers = await projects.ListDeveloperOptionsAsync(cancellationToken);
        return Result<ProjectAdminResponse>.Success(ProjectAdminResponse.From(row, locations, developers));
    }
}
