using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Properties;

/// <summary>
/// Refuses a code the column cannot hold, by name, instead of storing the default.
///
/// The enum codes are mapped with a switch whose fallback is the default value, which is the right
/// shape for reading a row that is already stored and the wrong one for reading a request: an
/// unknown delivery status came back null, the save succeeded, and the office lost the fact without
/// being told. An empty value still means "not provided" and stays allowed.
/// </summary>
public static class PropertyCodeChecks
{
    private static readonly string[] ListingTypes = ["sale", "rent"];

    private static readonly string[] FinishingCodes = ["unknown", "none", "semi", "fully", "super_lux", "ultra_lux"];

    private static readonly string[] DeliveryStatusCodes = ["ready", "semi_finished", "off_plan"];

    private static readonly string[] RentPeriodCodes = ["month", "year"];

    /// <summary>The first refusal, or null when every code is one the columns hold.</summary>
    public static Error? Check(
        string? listingType,
        string? finishing,
        string? deliveryStatus,
        string? rentPeriod)
    {
        if (Unknown(listingType, ListingTypes))
        {
            return Error.Validation("listingType", "نوع العرض لازم يكون sale أو rent");
        }

        if (Unknown(finishing, FinishingCodes))
        {
            return Error.Validation(
                "finishing",
                "حالة التشطيب لازم تكون واحدة من: unknown, none, semi, fully, super_lux, ultra_lux");
        }

        if (Unknown(deliveryStatus, DeliveryStatusCodes))
        {
            return Error.Validation(
                "deliveryStatus",
                "حالة التسليم لازم تكون واحدة من: ready, semi_finished, off_plan");
        }

        if (Unknown(rentPeriod, RentPeriodCodes))
        {
            return Error.Validation("rentPeriod", "مدة الإيجار لازم تكون month أو year");
        }

        return null;
    }

    /// <summary>An empty value is "not provided"; anything else has to be in the list.</summary>
    private static bool Unknown(string? code, string[] allowed) =>
        !string.IsNullOrWhiteSpace(code) && !allowed.Contains(code.Trim(), StringComparer.OrdinalIgnoreCase);
}
