using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Common.ValueObjects;
using Marseilia.Domain.Crm;
using Marseilia.Domain.Properties;

namespace Marseilia.Application.Features.Properties.CreateProperty;

/// <summary>
/// Creates a draft listing: the reference code is assigned here, the slug is made
/// unique here, and the owner's phone reuses an existing contact rather than creating
/// a second person with the same number.
/// </summary>
public sealed class CreatePropertyHandler(
    IPropertyRepository properties,
    IContactRepository contacts,
    IReferenceDataRepository referenceData,
    IReferenceCodeGenerator referenceCodes,
    IArabicNormalizer normalizer,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<CreatePropertyRequest, AdminPropertyResponse>
{
    public async Task<Result<AdminPropertyResponse>> HandleAsync(
        CreatePropertyRequest request,
        CancellationToken cancellationToken)
    {
        var now = clock.UtcNow;

        var propertyTypeId = await referenceData.GetPropertyTypeIdAsync(request.PropertyType, cancellationToken);
        if (propertyTypeId is null)
        {
            return Result<AdminPropertyResponse>.Failure(
                Error.Validation("propertyType", "نوع العقار غير معروف"));
        }

        var codeRefusal = PropertyCodeChecks.Check(
            request.ListingType, request.Finishing, request.DeliveryStatus, request.RentPeriod);
        if (codeRefusal is not null)
        {
            return Result<AdminPropertyResponse>.Failure(codeRefusal);
        }

        var amenityIds = await referenceData.GetAmenityIdsAsync(request.Amenities, cancellationToken);
        var referenceCode = await referenceCodes.NextPropertyReferenceAsync(cancellationToken);
        var slug = SlugBuilder.Build(referenceCode, request.PropertyType, request.Bedrooms, null);
        slug = await EnsureUniqueSlugAsync(slug, cancellationToken);

        var property = Property.CreateDraft(
            request.TitleAr,
            propertyTypeId.Value,
            PropertyEnumCodes.ListingTypeFromCode(request.ListingType),
            request.LocationId,
            slug,
            now,
            currentUser.UserId,
            referenceCode);

        property.AssignReference(referenceCode);
        property.SetListingType(
            PropertyEnumCodes.ListingTypeFromCode(request.ListingType),
            PropertyEnumCodes.RentPeriodFromCode(request.RentPeriod));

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
            sourceDetail: null,
            request.AssignedAgentId,
            now,
            currentUser.UserId);

        property.SetInitialPrice(
            request.Price,
            "EGP",
            PropertyEnumCodes.RentPeriodFromCode(request.RentPeriod));

        property.AddAmenities(amenityIds);

        if (request.OwnerContact is not null)
        {
            var phone = PhoneNumber.Create(request.OwnerContact.Phone);
            if (phone.IsFailure)
            {
                return Result<AdminPropertyResponse>.Failure(phone.Error);
            }

            var existing = await contacts.FindByPhoneAsync(phone.Value.E164, cancellationToken);
            if (existing is null)
            {
                existing = Contact.Create(
                    request.OwnerContact.FullName,
                    request.OwnerContact.Phone,
                    phone.Value,
                    email: null,
                    now,
                    currentUser.UserId);
                await contacts.AddAsync(existing, cancellationToken);

                // The contact has to exist before the listing points at it: an unsaved contact has
                // no id yet, and the listing's foreign key rejects the zero EF would write.
                await unitOfWork.SaveChangesAsync(cancellationToken);
            }

            property.SetOwnerContact(existing.Id);
        }

        property.SetSearchText(normalizer.Normalize(
            $"{property.TitleAr} {property.DescriptionAr} {request.AddressText}"));

        await properties.AddAsync(property, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<AdminPropertyResponse>.Success(
            PropertyMapper.ToAdminResponse(property, request.Amenities));
    }

    private async Task<string> EnsureUniqueSlugAsync(string slug, CancellationToken cancellationToken)
    {
        var candidate = slug;
        var suffix = 2;

        while (await properties.SlugExistsAsync(candidate, cancellationToken))
        {
            candidate = SlugBuilder.WithSuffix(slug, suffix++);
        }

        return candidate;
    }
}
