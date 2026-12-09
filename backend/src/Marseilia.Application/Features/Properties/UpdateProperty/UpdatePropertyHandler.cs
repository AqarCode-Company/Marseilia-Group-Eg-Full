using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Admin;
using Marseilia.Domain.Common;
using Marseilia.Domain.Properties;

namespace Marseilia.Application.Features.Properties.UpdateProperty;

/// <summary>
/// Edits an existing listing. Same validation as create, plus the optimistic concurrency
/// check: two agents editing the same unit must not silently overwrite each other, and the
/// price change goes through the same rule that writes the price history row.
/// </summary>
public sealed record UpdatePropertyRequest
{
    public string TitleAr { get; init; } = string.Empty;

    public string? TitleEn { get; init; }

    public string? DescriptionAr { get; init; }

    public string PropertyType { get; init; } = string.Empty;

    public string ListingType { get; init; } = "sale";

    public string? RentPeriod { get; init; }

    public int LocationId { get; init; }

    public string? AddressText { get; init; }

    public decimal? Latitude { get; init; }

    public decimal? Longitude { get; init; }

    public decimal? AreaSqm { get; init; }

    public byte? Bedrooms { get; init; }

    public byte? Bathrooms { get; init; }

    public short? Floor { get; init; }

    public short? FloorsTotal { get; init; }

    public string Finishing { get; init; } = "unknown";

    public string? DeliveryStatus { get; init; }

    public int? ProjectId { get; init; }

    public decimal? Price { get; init; }

    public int? AssignedAgentId { get; init; }

    public string RowVersion { get; init; } = string.Empty;
}

public sealed class UpdatePropertyHandler(
    IPropertyRepository properties,
    IReferenceDataRepository referenceData,
    IAdminReadModel readModel,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<(long Id, UpdatePropertyRequest Request), AdminPropertyListItem>
{
    public async Task<Result<AdminPropertyListItem>> HandleAsync(
        (long Id, UpdatePropertyRequest Request) command,
        CancellationToken cancellationToken)
    {
        var (id, request) = command;

        var property = await properties.GetForUpdateAsync(id, cancellationToken);
        if (property is null)
        {
            return Result<AdminPropertyListItem>.Failure(Error.NotFound("العقار غير موجود"));
        }

        if (!string.IsNullOrWhiteSpace(request.RowVersion) &&
            Convert.ToBase64String(property.RowVersion) != request.RowVersion)
        {
            return Result<AdminPropertyListItem>.Failure(
                Error.Conflict("concurrency", "العقار اتعدّل من حد تاني. حدّث الصفحة وجرّب تاني."));
        }

        if (string.IsNullOrWhiteSpace(request.TitleAr) || request.TitleAr.Trim().Length < 8)
        {
            return Result<AdminPropertyListItem>.Failure(
                Error.Validation("titleAr", "العنوان مطلوب، ٨ حروف على الأقل"));
        }

        var propertyTypeId = await referenceData.GetPropertyTypeIdAsync(request.PropertyType, cancellationToken);
        if (propertyTypeId is null)
        {
            return Result<AdminPropertyListItem>.Failure(Error.Validation("propertyType", "نوع العقار غير معروف"));
        }

        if (property.PropertyTypeId != propertyTypeId.Value)
        {
            // The type is part of the listing's identity on the public site (its slug and its
            // filters). Changing it on a published listing is a withdraw-and-recreate, not an
            // edit, so it is refused rather than silently reshaped.
            return Result<AdminPropertyListItem>.Failure(
                Error.Validation("propertyType", "نوع العقار مينفعش يتغير بعد الإنشاء. اعمل عقار جديد بالنوع الصح."));
        }

        var now = clock.UtcNow;

        property.UpdateDetails(
            request.TitleAr,
            request.TitleEn,
            request.DescriptionAr,
            request.LocationId,
            request.AddressText,
            request.Latitude,
            request.Longitude,
            request.AreaSqm,
            request.Bedrooms,
            request.Bathrooms,
            request.Floor,
            request.FloorsTotal,
            PropertyEnumCodes.FinishingFromCode(request.Finishing),
            PropertyEnumCodes.DeliveryStatusFromCode(request.DeliveryStatus),
            request.ProjectId,
            property.SourceDetail,
            request.AssignedAgentId,
            now,
            currentUser.UserId);

        property.SetListingType(
            PropertyEnumCodes.ListingTypeFromCode(request.ListingType),
            PropertyEnumCodes.RentPeriodFromCode(request.RentPeriod));

        if (property.Price != request.Price)
        {
            var priceChange = property.Price is null
                ? SetInitialPrice(property, request.Price)
                : property.ChangePrice(request.Price, "تعديل من شاشة التحرير", now, currentUser.UserId);

            if (priceChange.IsFailure)
            {
                return Result<AdminPropertyListItem>.Failure(priceChange.Error);
            }
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var item = await readModel.GetPropertyListItemAsync(id, cancellationToken);
        return item is null
            ? Result<AdminPropertyListItem>.Failure(Error.NotFound("العقار غير موجود"))
            : Result<AdminPropertyListItem>.Success(item);
    }

    private static Result SetInitialPrice(Property property, decimal? price)
    {
        property.SetInitialPrice(price, "EGP", null);
        return Result.Success();
    }
}
