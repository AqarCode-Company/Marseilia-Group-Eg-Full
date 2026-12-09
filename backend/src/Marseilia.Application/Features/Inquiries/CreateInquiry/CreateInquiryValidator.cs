using FluentValidation;

namespace Marseilia.Application.Features.Inquiries.CreateInquiry;

public sealed class CreateInquiryRequestValidator : AbstractValidator<CreateInquiryRequest>
{
    public CreateInquiryRequestValidator()
    {
        RuleFor(x => x.Kind)
            .Must(kind => kind is "property_enquiry" or "buyer_request" or "owner_request" or "contact_message")
            .WithMessage("نوع الطلب غير معروف");

        RuleFor(x => x.Phone)
            .Matches(@"^(\+?20|0)?1[0125][0-9]{8}$")
            .WithMessage("اكتب رقم موبايل صحيح يبدأ بـ 01");

        // A name is optional here on purpose: the office calls the number back, and the handler
        // already falls back to the phone as the contact's display name. Requiring it on a public
        // form costs leads, and the phone is the identity in this business.
        RuleFor(x => x.FullName).MaximumLength(160).WithMessage("الاسم أطول من المسموح");

        RuleFor(x => x.Message).MaximumLength(2000);
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email))
            .WithMessage("الإيميل غير صحيح");

        RuleFor(x => x.Consent)
            .Equal(true)
            .WithMessage("لازم توافق على إننا نتواصل معاك");

        RuleFor(x => x.ConsentVersion).NotEmpty();
        RuleFor(x => x.PropertyReference)
            .NotEmpty()
            .When(x => x.Kind == "property_enquiry")
            .WithMessage("العقار مطلوب");

        RuleFor(x => x.BudgetMax)
            .GreaterThanOrEqualTo(x => x.BudgetMin!.Value)
            .When(x => x.BudgetMin.HasValue && x.BudgetMax.HasValue)
            .WithMessage("أقصى ميزانية لازم تكون أكبر من أدنى ميزانية");
    }
}
