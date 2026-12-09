using FluentValidation;

namespace Marseilia.Application.Features.Properties.CreateProperty;

/// <summary>
/// Arabic on the fields a visitor could see, English on admin-only fields. The wording
/// lives here, not in either frontend, so the two apps cannot disagree.
/// </summary>
public sealed class CreatePropertyRequestValidator : AbstractValidator<CreatePropertyRequest>
{
    public CreatePropertyRequestValidator()
    {
        RuleFor(x => x.TitleAr).NotEmpty().MaximumLength(200).WithMessage("اكتب عنوان العقار");
        RuleFor(x => x.PropertyType).NotEmpty();
        RuleFor(x => x.ListingType).Must(v => v is "sale" or "rent").WithMessage("نوع العرض لازم يكون بيع أو إيجار");
        RuleFor(x => x.Finishing)
            .Must(v => v is "unknown" or "none" or "semi" or "fully" or "super_lux" or "ultra_lux")
            .WithMessage("حالة التشطيب لازم تكون واحدة من: unknown, none, semi, fully, super_lux, ultra_lux");
        RuleFor(x => x.DeliveryStatus)
            .Must(v => v is null or "ready" or "semi_finished" or "off_plan")
            .WithMessage("حالة التسليم لازم تكون واحدة من: ready, semi_finished, off_plan");
        RuleFor(x => x.RentPeriod)
            .Must(v => v is null or "month" or "year")
            .WithMessage("مدة الإيجار لازم تكون month أو year");
        RuleFor(x => x.AreaSqm).GreaterThan(0).When(x => x.AreaSqm.HasValue).WithMessage("المساحة لازم تكون أكبر من صفر");
        RuleFor(x => x.Bedrooms).InclusiveBetween((byte)0, (byte)20).When(x => x.Bedrooms.HasValue);
        RuleFor(x => x.Bathrooms).InclusiveBetween((byte)0, (byte)20).When(x => x.Bathrooms.HasValue);
        RuleFor(x => x.Floor).InclusiveBetween((short)-5, (short)100).When(x => x.Floor.HasValue);
        RuleFor(x => x.RentPeriod).NotNull().When(x => x.ListingType == "rent")
            .WithMessage("حدد مدة الإيجار: شهري ولا سنوي");
        RuleFor(x => x.Price).GreaterThanOrEqualTo(0).When(x => x.Price.HasValue);
        RuleFor(x => x.LocationId).GreaterThan(0).WithMessage("اختار المنطقة");
        RuleFor(x => x.OwnerContact!.Phone).Matches(@"^01[0125][0-9]{8}$")
            .When(x => x.OwnerContact is not null)
            .WithMessage("رقم الموبايل غير صحيح");
        RuleFor(x => x.OwnerContact!.FullName).NotEmpty()
            .When(x => x.OwnerContact is not null)
            .WithMessage("اكتب اسم المالك");
    }
}
