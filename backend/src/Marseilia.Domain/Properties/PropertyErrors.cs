using Marseilia.Domain.Common;

namespace Marseilia.Domain.Properties;

public static class PropertyErrors
{
    public static readonly Error NotFound = Error.NotFound("العقار غير موجود");

    public static readonly Error CannotPublishWithoutReference =
        Error.InvalidTransition("مينفعش ننشر عقار من غير كود");

    public static readonly Error NothingToChange =
        Error.InvalidTransition("مفيش تغيير في الحالة أو السعر");

    public static readonly Error CannotReopenClosedDeal =
        Error.InvalidTransition("العقار اتباع أو اتأجر، اعمل عرض جديد بكود جديد");

    public static readonly Error PriceChangeWithoutPrice =
        Error.Validation("price", "لازم تحدد السعر الجديد");

    public static readonly Error RentNeedsPeriod =
        Error.Validation("rentPeriod", "لازم تحدد مدة الإيجار: شهري ولا سنوي");

    public static readonly Error HasOpenLeads =
        Error.Conflict("has_open_leads", "العقار عليه عملاء مفتوحين، اسحبه بدل ما تمسحه");

    public static readonly Error InvalidArea =
        Error.Validation("areaSqm", "المساحة لازم تكون أكبر من صفر");
}
