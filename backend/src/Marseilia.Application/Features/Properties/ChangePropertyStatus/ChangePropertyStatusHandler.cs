using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;
using Marseilia.Domain.Properties;

namespace Marseilia.Application.Features.Properties.ChangePropertyStatus;

public sealed record ChangePropertyStatusRequest
{
    public long PropertyId { get; init; }

    public string Status { get; init; } = "available";

    public decimal? Price { get; init; }

    public string? Note { get; init; }
}

/// <summary>
/// The one write that publishes or withdraws a listing. Publishing needs
/// properties.publish, every other transition needs properties.write, and the domain
/// refuses to reopen a sold or rented unit.
/// </summary>
public sealed class ChangePropertyStatusHandler(
    IPropertyRepository properties,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<ChangePropertyStatusRequest, AdminPropertyResponse>
{
    public async Task<Result<AdminPropertyResponse>> HandleAsync(
        ChangePropertyStatusRequest request,
        CancellationToken cancellationToken)
    {
        var property = await properties.GetForUpdateAsync(request.PropertyId, cancellationToken);
        if (property is null)
        {
            return Result<AdminPropertyResponse>.Failure(PropertyErrors.NotFound);
        }

        var next = PropertyEnumCodes.StatusFromCode(request.Status);
        var needsPublishPermission = next is PropertyStatus.Available or PropertyStatus.Reserved;
        var required = needsPublishPermission ? PermissionCodes.PropertiesPublish : PermissionCodes.PropertiesWrite;

        if (!currentUser.Can(required))
        {
            return Result<AdminPropertyResponse>.Failure(Error.Forbidden());
        }

        var result = property.ChangeStatus(next, request.Price ?? property.Price, request.Note, clock.UtcNow, currentUser.UserId);
        if (result.IsFailure)
        {
            return Result<AdminPropertyResponse>.Failure(result.Error);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<AdminPropertyResponse>.Success(PropertyMapper.ToAdminResponse(property, []));
    }
}
