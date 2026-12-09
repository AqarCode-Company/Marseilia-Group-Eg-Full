using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Properties;

namespace Marseilia.Application.Features.Properties.ArchiveProperty;

public sealed record ArchivePropertyRequest(long PropertyId);

/// <summary>
/// Removes a listing from the dashboard and the site without destroying its history.
/// The row is soft-deleted, so the price history, the media metadata and the audit rows
/// stay readable for whoever asks later what happened to a unit.
///
/// Two refusals keep this safe: a listing that still has an open lead or a deal is
/// archived only after the work on it is closed, and a listing that is live on the site
/// is withdrawn first. Archiving a published unit in one click is how an office loses a
/// listing it was still selling.
/// </summary>
public sealed class ArchivePropertyHandler(
    IPropertyRepository properties,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<ArchivePropertyRequest, bool>
{
    public async Task<Result<bool>> HandleAsync(
        ArchivePropertyRequest request,
        CancellationToken cancellationToken)
    {
        var property = await properties.GetForUpdateAsync(request.PropertyId, cancellationToken);
        if (property is null)
        {
            return Result<bool>.Failure(Error.NotFound("العقار غير موجود"));
        }

        if (await properties.HasOpenLeadsOrDealAsync(request.PropertyId, cancellationToken))
        {
            return Result<bool>.Failure(
                Error.Conflict("open_work", "العقار عليه طلبات أو صفقة مفتوحة. اقفلها الأول وبعدها أرشفه."));
        }

        if (property.Status is PropertyStatus.Available or PropertyStatus.Reserved)
        {
            return Result<bool>.Failure(
                Error.Conflict("published", "العقار منشور على الموقع. اسحبه من الموقع الأول وبعدها أرشفه."));
        }

        var archived = property.Archive(clock.UtcNow, currentUser.UserId);
        if (archived.IsFailure)
        {
            return Result<bool>.Failure(archived.Error);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }
}
