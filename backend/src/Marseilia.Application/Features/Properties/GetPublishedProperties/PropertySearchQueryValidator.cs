using FluentValidation;

namespace Marseilia.Application.Features.Properties.GetPublishedProperties;

public sealed class PropertySearchQueryValidator : AbstractValidator<PropertySearchQuery>
{
    public PropertySearchQueryValidator()
    {
        RuleFor(x => x.Sort)
            .Must(sort => PropertySearchQuery.AllowedSorts.Contains(sort))
            .WithMessage("ترتيب غير معروف");

        RuleFor(x => x.ListingType)
            .Must(value => value is null or "sale" or "rent")
            .WithMessage("نوع العرض لازم يكون بيع أو إيجار");

        RuleFor(x => x.Page).GreaterThan(0).WithMessage("رقم الصفحة لازم يكون 1 أو أكثر");
        RuleFor(x => x.PageSize).InclusiveBetween(1, 60).WithMessage("عدد النتائج في الصفحة من 1 لـ 60");
        RuleFor(x => x.PriceMin).GreaterThanOrEqualTo(0).When(x => x.PriceMin.HasValue);
        RuleFor(x => x.PriceMax).GreaterThanOrEqualTo(0).When(x => x.PriceMax.HasValue);
        RuleFor(x => x.PriceMax)
            .GreaterThanOrEqualTo(x => x.PriceMin!.Value)
            .When(x => x.PriceMin.HasValue && x.PriceMax.HasValue)
            .WithMessage("أقصى سعر لازم يكون أكبر من أدنى سعر");
        RuleFor(x => x.AreaMin).GreaterThan(0).When(x => x.AreaMin.HasValue);
        RuleFor(x => x.AreaMax)
            .GreaterThanOrEqualTo(x => x.AreaMin!.Value)
            .When(x => x.AreaMin.HasValue && x.AreaMax.HasValue)
            .WithMessage("أقصى مساحة لازم تكون أكبر من أدنى مساحة");
    }
}
