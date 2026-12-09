using Marseilia.Domain.Reference;

namespace Marseilia.Application.Features.Projects;

/// <summary>
/// The status as the client reads it. "unverified" never reaches a public page, because a project
/// cannot be published without a verification status, but the mapping is total so a future state
/// cannot leak an empty string.
/// </summary>
internal static class ProjectStatusCodes
{
    public static string ToCode(this ProjectStatus status) => status switch
    {
        ProjectStatus.Planned => "planned",
        ProjectStatus.UnderConstruction => "under_construction",
        ProjectStatus.Ready => "ready",
        _ => "unverified",
    };
}
