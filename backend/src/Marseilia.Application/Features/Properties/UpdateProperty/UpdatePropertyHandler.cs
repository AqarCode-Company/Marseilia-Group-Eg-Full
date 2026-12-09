using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Admin;
using Marseilia.Application.Features.Properties.CreateProperty;
using Marseilia.Domain.Common;
using Marseilia.Domain.Common.ValueObjects;
using Marseilia.Domain.Crm;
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

    /// <summary>
    /// The whole amenity set, not a delta: the form shows every amenity it can attach, so what it
    /// sends is what the listing carries afterwards. An empty list clears them.
    /// </summary>
    public IReadOnlyList<string> Amenities { get; init; } = [];

    /// <summary>The owner on file. Null leaves the owner untouched; a phone re-points the listing.</summary>
    public OwnerContactRequest? OwnerContact { get; init; }

    public string RowVersion { get; init; } = string.Empty;
}

public sealed class UpdatePropertyHandler(
    IPropertyRepository properties,
    IReferenceDataRepository referenceData,
    IContactRepository contacts,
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

        var codeRefusal = PropertyCodeChecks.Check(
            request.ListingType, request.Finishing, request.DeliveryStatus, request.RentPeriod);
        if (codeRefusal is not null)
        {
            return Result<AdminPropertyListItem>.Failure(codeRefusal);
        }

        property.SetListingType(
            PropertyEnumCodes.ListingTypeFromCode(request.ListingType),
            PropertyEnumCodes.RentPeriodFromCode(request.RentPeriod));

        property.SetAmenities(await referenceData.GetAmenityIdsAsync(request.Amenities, cancellationToken));

        if (request.OwnerContact is not null)
        {
            var phone = PhoneNumber.Create(request.OwnerContact.Phone);
            if (phone.IsFailure)
            {
                return Result<AdminPropertyListItem>.Failure(phone.Error);
            }

            var owner = await contacts.FindByPhoneAsync(phone.Value.E164, cancellationToken);
            if (owner is null)
            {
                owner = Contact.Create(
                    request.OwnerContact.FullName,
                    request.OwnerContact.Phone,
                    phone.Value,
                    email: null,
                    now,
                    currentUser.UserId);
                await contacts.AddAsync(owner, cancellationToken);

                // Same reason as the create path: the row must exist before the listing's foreign
                // key can point at it. The listing's own changes save on the final SaveChanges.
                await unitOfWork.SaveChangesAsync(cancellationToken);
            }

            property.SetOwnerContact(owner.Id);
        }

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
