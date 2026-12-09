using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Content;
using Marseilia.Domain.Identity;

namespace Marseilia.Application.Features.Settings;

public sealed record SettingItem(string Key, string? Value, string? VerificationStatus);

public sealed record UpdateSettingsRequest(IReadOnlyList<SettingItem> Items);

public sealed record SettingResponse(
    string Key,
    string GroupName,
    string? Value,
    string ValueType,
    bool IsPublic,
    string VerificationStatus,
    string? DescriptionAr);

/// <summary>
/// Settings are admin work because they are how an unconfirmed identity gets
/// corrected without a deploy. The verification status is edited here next to the
/// value, so nobody can publish a fact without saying how sure they are.
/// </summary>
public sealed class UpdateSettingsHandler(
    ISiteSettingsRepository settings,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<UpdateSettingsRequest, IReadOnlyList<SettingResponse>>
{
    public async Task<Result<IReadOnlyList<SettingResponse>>> HandleAsync(
        UpdateSettingsRequest request,
        CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<IReadOnlyList<SettingResponse>>.Failure(Error.Forbidden());
        }

        if (request.Items.Count == 0)
        {
            return Result<IReadOnlyList<SettingResponse>>.Failure(
                Error.Validation("items", "مفيش إعدادات للتحديث"));
        }

        var existing = await settings.GetAsync(publicOnly: false, cancellationToken);
        var byKey = existing.ToDictionary(s => s.SettingKey, StringComparer.OrdinalIgnoreCase);
        var now = clock.UtcNow;
        var updated = new List<SiteSetting>();

        foreach (var item in request.Items)
        {
            if (!byKey.TryGetValue(item.Key, out var row))
            {
                return Result<IReadOnlyList<SettingResponse>>.Failure(
                    Error.Validation("key", $"الإعداد {item.Key} غير معروف"));
            }

            var codeRefusal = VerificationCodeCheck.Check(item.VerificationStatus);
            if (codeRefusal is not null)
            {
                return Result<IReadOnlyList<SettingResponse>>.Failure(codeRefusal);
            }

            row.ValueText = item.Value;
            if (!string.IsNullOrWhiteSpace(item.VerificationStatus))
            {
                row.VerificationStatus = VerificationStatusCodes.FromCode(item.VerificationStatus);
            }

            row.UpdatedAtUtc = now;
            row.UpdatedByUserId = currentUser.UserId;
            updated.Add(row);
        }

        await settings.UpsertAsync(updated, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        IReadOnlyList<SettingResponse> response = updated
            .Select(s => new SettingResponse(
                s.SettingKey,
                s.GroupName,
                s.ValueText,
                s.ValueType,
                s.IsPublic,
                s.VerificationStatus.ToCode(),
                s.DescriptionAr))
            .ToList();

        return Result<IReadOnlyList<SettingResponse>>.Success(response);
    }
}
