using Marseilia.Domain.Common;
using Marseilia.Domain.Common.ValueObjects;

namespace Marseilia.Domain.Properties;

/// <summary>
/// One listing. The reference code is the identity a person quotes; the status and
/// the price are the two facts the office argues about later, so every change to
/// them writes a <see cref="PropertyStatusHistory"/> row in the same transaction.
/// </summary>
public sealed partial class Property : Entity<long>, IAuditableEntity, ISoftDeletable, IHasRowVersion
{
    private readonly List<PropertyStatusHistory> _history = [];
    private readonly List<PropertyMedia> _media = [];
    private readonly List<PropertyAmenity> _amenities = [];

    private Property()
    {
    }

    public string ReferenceCode { get; private set; } = string.Empty;

    public string Slug { get; private set; } = string.Empty;

    public string TitleAr { get; private set; } = string.Empty;

    public string? TitleEn { get; private set; }

    public string? DescriptionAr { get; private set; }

    /// <summary>Normalised Arabic text written by the ArabicNormalizer, used by the search filter.</summary>
    public string? SearchText { get; private set; }

    public byte PropertyTypeId { get; private set; }

    public ListingType ListingType { get; private set; }

    public PropertyStatus Status { get; private set; } = PropertyStatus.Draft;

    public decimal? Price { get; private set; }

    public string Currency { get; private set; } = "EGP";

    public RentPeriod? RentPeriod { get; private set; }

    public int LocationId { get; private set; }

    /// <summary>Street-level text. Staff-only: it never leaves the admin route group.</summary>
    public string? AddressText { get; private set; }

    public decimal? Latitude { get; private set; }

    public decimal? Longitude { get; private set; }

    public decimal? AreaSqm { get; private set; }

    public byte? Bedrooms { get; private set; }

    public byte? Bathrooms { get; private set; }

    public short? Floor { get; private set; }

    public short? FloorsTotal { get; private set; }

    public Finishing Finishing { get; private set; } = Finishing.Unknown;

    public DeliveryStatus? DeliveryStatus { get; private set; }

    public int? ProjectId { get; private set; }

    public long? OwnerContactId { get; private set; }

    public PropertySourceKind SourceKind { get; private set; } = PropertySourceKind.Owner;

    public string? SourceDetail { get; private set; }

    public int? AssignedAgentId { get; private set; }

    public DateTimeOffset? PublishedAtUtc { get; private set; }

    public byte[] RowVersion { get; set; } = [];

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }

    public bool IsDeleted { get; set; }

    public DateTimeOffset? DeletedAtUtc { get; set; }

    public int? DeletedByUserId { get; set; }

    public IReadOnlyCollection<PropertyStatusHistory> History => _history;

    public IReadOnlyCollection<PropertyMedia> Media => _media;

    public IReadOnlyCollection<PropertyAmenity> Amenities => _amenities;

    /// <summary>Null price is a first-class state: the site shows "السعر عند الطلب".</summary>
    public bool PriceOnRequest => Price is null;

    public Money? PriceMoney => Price is null ? null : new Money(Price.Value, Currency);

    public static Property CreateDraft(
        string titleAr,
        byte propertyTypeId,
        ListingType listingType,
        int locationId,
        string slug,
        DateTimeOffset atUtc,
        int? byUserId,
        string referenceCode = "DL-000000")
    {
        if (string.IsNullOrWhiteSpace(titleAr))
        {
            throw new DomainException("A property needs an Arabic title.");
        }

        return new Property
        {
            ReferenceCode = referenceCode,
            Slug = slug,
            TitleAr = titleAr.Trim(),
            PropertyTypeId = propertyTypeId,
            ListingType = listingType,
            LocationId = locationId,
            Status = PropertyStatus.Draft,
            CreatedAtUtc = atUtc,
            UpdatedAtUtc = atUtc,
            CreatedByUserId = byUserId,
            UpdatedByUserId = byUserId,
        };
    }

    /// <summary>Called once by the reference code generator, before the first save.</summary>
    public void AssignReference(string referenceCode)
    {
        if (Status != PropertyStatus.Draft)
        {
            throw new DomainException("A reference code is assigned before a listing is published.");
        }

        ReferenceCode = referenceCode;
    }

    public void SetSearchText(string? normalisedText) => SearchText = normalisedText;

    /// <summary>Price at creation time. A draft has no history yet, so this writes no row.</summary>
    public void SetInitialPrice(decimal? price, string currency, RentPeriod? rentPeriod)
    {
        if (Status != PropertyStatus.Draft)
        {
            throw new DomainException("The initial price is set on a draft; later changes go through ChangeStatus.");
        }

        if (price is < 0)
        {
            throw new DomainException("A price cannot be negative.");
        }

        Price = price;
        Currency = currency;
        RentPeriod = ListingType == ListingType.Rent ? rentPeriod : null;
    }

    public void SetOwnerContact(long? contactId) => OwnerContactId = contactId;


    public void UpdateDetails(
        string titleAr,
        string? titleEn,
        string? descriptionAr,
        int locationId,
        string? addressText,
        decimal? latitude,
        decimal? longitude,
        decimal? areaSqm,
        byte? bedrooms,
        byte? bathrooms,
        short? floor,
        short? floorsTotal,
        Finishing finishing,
        DeliveryStatus? deliveryStatus,
        int? projectId,
        string? sourceDetail,
        int? assignedAgentId,
        DateTimeOffset atUtc,
        int? byUserId)
    {
        if (areaSqm is <= 0)
        {
            throw new DomainException("Area must be greater than zero when provided.");
        }

        TitleAr = titleAr.Trim();
        TitleEn = titleEn?.Trim();
        DescriptionAr = descriptionAr;
        LocationId = locationId;
        AddressText = addressText;
        Latitude = latitude;
        Longitude = longitude;
        AreaSqm = areaSqm;
        Bedrooms = bedrooms;
        Bathrooms = bathrooms;
        Floor = floor;
        FloorsTotal = floorsTotal;
        Finishing = finishing;
        DeliveryStatus = deliveryStatus;
        ProjectId = projectId;
        SourceDetail = sourceDetail;
        AssignedAgentId = assignedAgentId;
        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
    }

    /// <summary>
    /// The one place a status or price changes. Every accepted change appends a
    /// history row; every refusal returns an <see cref="Error"/> and changes nothing.
    /// </summary>
    public Result ChangeStatus(
        PropertyStatus next,
        decimal? newPrice,
        string? note,
        DateTimeOffset atUtc,
        int? byUserId)
    {
        if (next == PropertyStatus.Available && string.IsNullOrWhiteSpace(ReferenceCode))
        {
            return Result.Failure(PropertyErrors.CannotPublishWithoutReference);
        }

        if (next == Status && newPrice == Price)
        {
            return Result.Failure(PropertyErrors.NothingToChange);
        }

        if (Status is PropertyStatus.Sold or PropertyStatus.Rented && next == PropertyStatus.Available)
        {
            return Result.Failure(PropertyErrors.CannotReopenClosedDeal);
        }

        if (newPrice is < 0)
        {
            return Result.Failure(PropertyErrors.PriceChangeWithoutPrice);
        }

        _history.Add(new PropertyStatusHistory
        {
            PropertyId = Id,
            OldStatus = Status,
            NewStatus = next,
            OldPrice = Price,
            NewPrice = newPrice,
            Note = note,
            ChangedAtUtc = atUtc,
            ChangedByUserId = byUserId,
        });

        Status = next;
        Price = newPrice;

        if (next == PropertyStatus.Available && PublishedAtUtc is null)
        {
            PublishedAtUtc = atUtc;
        }

        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
        return Result.Success();
    }

    public Result ChangePrice(decimal? newPrice, string? note, DateTimeOffset atUtc, int? byUserId) =>
        ChangeStatus(Status, newPrice, note, atUtc, byUserId);

    public void AssignAgent(int? agentId, DateTimeOffset atUtc, int? byUserId)
    {
        AssignedAgentId = agentId;
        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
    }

    public void SetListingType(ListingType listingType, RentPeriod? rentPeriod)
    {
        if (listingType == ListingType.Rent && rentPeriod is null)
        {
            throw new DomainException("A rental listing needs a rent period.");
        }

        ListingType = listingType;
        RentPeriod = listingType == ListingType.Rent ? rentPeriod : null;
    }

    public void AddMedia(PropertyMedia media)
    {
        _media.Add(media);
        NormaliseMediaOrder();
    }

    /// <summary>
    /// Replaces the amenity set with exactly what the form sent. The editor shows every amenity a
    /// listing can carry, so an unticked box is a decision to remove, not a field it left out.
    /// </summary>
    public void SetAmenities(IEnumerable<byte> amenityIds)
    {
        var wanted = amenityIds.ToHashSet();
        _amenities.RemoveAll(existing => !wanted.Contains(existing.AmenityId));

        foreach (var amenityId in wanted.Where(id => _amenities.All(a => a.AmenityId != id)))
        {
            _amenities.Add(new PropertyAmenity { PropertyId = Id, AmenityId = amenityId });
        }
    }

    public void AddAmenities(IEnumerable<byte> amenityIds)
    {
        foreach (var amenityId in amenityIds)
        {
            if (_amenities.All(a => a.AmenityId != amenityId))
            {
                _amenities.Add(new PropertyAmenity { PropertyId = Id, AmenityId = amenityId });
            }
        }
    }

    /// <summary>
    /// Archives a listing: the row stays for the history and the audit trail, and every
    /// query stops seeing it because the model carries a soft-delete filter. A live
    /// listing has to be withdrawn first, so nothing disappears from the site by accident.
    /// </summary>
    public Result Archive(DateTimeOffset atUtc, int? byUserId)
    {
        if (IsDeleted)
        {
            return Result.Failure(Error.Conflict("archived", "العقار مؤرشف بالفعل"));
        }

        if (Status is PropertyStatus.Available or PropertyStatus.Reserved)
        {
            return Result.Failure(Error.Conflict("published", "اسحب العقار من الموقع الأول وبعدها أرشفه"));
        }

        IsDeleted = true;
        DeletedAtUtc = atUtc;
        DeletedByUserId = byUserId;
        UpdatedAtUtc = atUtc;
        UpdatedByUserId = byUserId;
        return Result.Success();
    }

    /// <summary>A published listing is visible only while it is available or reserved.</summary>
    public bool IsPubliclyVisible =>
        !IsDeleted && PublishedAtUtc is not null &&
        Status is PropertyStatus.Available or PropertyStatus.Reserved;
}
