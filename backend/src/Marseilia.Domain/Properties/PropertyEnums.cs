namespace Marseilia.Domain.Properties;

public enum PropertyStatus
{
    Draft = 0,
    Available = 1,
    Reserved = 2,
    Sold = 3,
    Rented = 4,
    Withdrawn = 5,
}

public enum ListingType
{
    Sale = 0,
    Rent = 1,
}

public enum Finishing
{
    Unknown = 0,
    None = 1,
    Semi = 2,
    Fully = 3,
    SuperLux = 4,
    UltraLux = 5,
}

public enum DeliveryStatus
{
    Ready = 0,
    SemiFinished = 1,
    OffPlan = 2,
}

public enum RentPeriod
{
    Month = 0,
    Year = 1,
}

public enum PropertySourceKind
{
    Owner = 0,
    Developer = 1,
    PartnerOffice = 2,
    Internal = 3,
}

/// <summary>
/// The wire format is the lowercase string code used in the database and the API,
/// so a consumer never needs a numeric table.
/// </summary>
public static class PropertyEnumCodes
{
    public static string ToCode(this PropertyStatus value) => value switch
    {
        PropertyStatus.Available => "available",
        PropertyStatus.Reserved => "reserved",
        PropertyStatus.Sold => "sold",
        PropertyStatus.Rented => "rented",
        PropertyStatus.Withdrawn => "withdrawn",
        _ => "draft",
    };

    public static PropertyStatus StatusFromCode(string? code) => code switch
    {
        "available" => PropertyStatus.Available,
        "reserved" => PropertyStatus.Reserved,
        "sold" => PropertyStatus.Sold,
        "rented" => PropertyStatus.Rented,
        "withdrawn" => PropertyStatus.Withdrawn,
        _ => PropertyStatus.Draft,
    };

    public static string ToCode(this ListingType value) => value == ListingType.Rent ? "rent" : "sale";

    public static ListingType ListingTypeFromCode(string? code) =>
        string.Equals(code, "rent", StringComparison.OrdinalIgnoreCase) ? ListingType.Rent : ListingType.Sale;

    public static string ToCode(this Finishing value) => value switch
    {
        Finishing.None => "none",
        Finishing.Semi => "semi",
        Finishing.Fully => "fully",
        Finishing.SuperLux => "super_lux",
        Finishing.UltraLux => "ultra_lux",
        Finishing.Unknown => "unknown",
        _ => "unknown",
    };

    public static Finishing FinishingFromCode(string? code) => code switch
    {
        "none" => Finishing.None,
        "semi" => Finishing.Semi,
        "fully" => Finishing.Fully,
        "super_lux" => Finishing.SuperLux,
        "ultra_lux" => Finishing.UltraLux,
        _ => Finishing.Unknown,
    };

    public static string ToCode(this DeliveryStatus value) => value switch
    {
        DeliveryStatus.Ready => "ready",
        DeliveryStatus.SemiFinished => "semi_finished",
        _ => "off_plan",
    };

    public static DeliveryStatus? DeliveryStatusFromCode(string? code) => code switch
    {
        "ready" => DeliveryStatus.Ready,
        "semi_finished" => DeliveryStatus.SemiFinished,
        "off_plan" => DeliveryStatus.OffPlan,
        _ => null,
    };

    public static string ToCode(this RentPeriod value) => value == RentPeriod.Year ? "year" : "month";

    public static RentPeriod? RentPeriodFromCode(string? code) => code switch
    {
        "month" => RentPeriod.Month,
        "year" => RentPeriod.Year,
        _ => null,
    };

    public static string ToCode(this PropertySourceKind value) => value switch
    {
        PropertySourceKind.Developer => "developer",
        PropertySourceKind.PartnerOffice => "partner_office",
        PropertySourceKind.Internal => "internal",
        _ => "owner",
    };

    public static PropertySourceKind SourceKindFromCode(string? code) => code switch
    {
        "developer" => PropertySourceKind.Developer,
        "partner_office" => PropertySourceKind.PartnerOffice,
        "internal" => PropertySourceKind.Internal,
        _ => PropertySourceKind.Owner,
    };
}
