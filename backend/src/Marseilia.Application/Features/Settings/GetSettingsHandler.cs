using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;

namespace Marseilia.Application.Features.Settings;

public sealed record GetSettingsQuery(string? Group);

/// <summary>
/// The settings screen: value, type and verification status side by side, because the
/// identity is still Probable and whoever edits a phone number must see that.
/// </summary>
public sealed class GetSettingsHandler(ISiteSettingsRepository settings, ICurrentUser currentUser)
    : IUseCaseHandler<GetSettingsQuery, IReadOnlyList<SettingResponse>>
{
    public async Task<Result<IReadOnlyList<SettingResponse>>> HandleAsync(
        GetSettingsQuery request,
        CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<IReadOnlyList<SettingResponse>>.Failure(Error.Forbidden());
        }

        var rows = string.IsNullOrWhiteSpace(request.Group)
            ? await settings.GetAsync(publicOnly: false, cancellationToken)
            : await settings.GetGroupAsync(request.Group, cancellationToken);

        IReadOnlyList<SettingResponse> response = rows
            .OrderBy(s => s.GroupName, StringComparer.Ordinal)
            .ThenBy(s => s.SettingKey, StringComparer.Ordinal)
            .Select(s => new SettingResponse(
                s.SettingKey,
                s.GroupName,
                s.ValueText,
                s.ValueType,
                s.IsPublic,
                s.VerificationStatus.ToCode(),
                s.DescriptionAr,
                s.Locale))
            .ToList();

        return Result<IReadOnlyList<SettingResponse>>.Success(response);
    }
}
