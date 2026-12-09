using FluentValidation;
using Marseilia.Domain.Content;

namespace Marseilia.Application.Features.Content;

internal static class ContentBlockRules
{
    // The ContentBlocks table only accepts these three codes (CK_ContentBlocks_Verif).
    public static readonly string[] Statuses = ["Confirmed", "Probable", "Unverified"];

    public static bool IsLocale(string? v) =>
        string.Equals(v, Locales.Arabic, StringComparison.OrdinalIgnoreCase)
        || string.Equals(v, Locales.English, StringComparison.OrdinalIgnoreCase);

    public static bool IsStatus(string? v) => v is null || Statuses.Contains(v);
}

public sealed class CreateContentBlockRequestValidator : AbstractValidator<CreateContentBlockRequest>
{
    public CreateContentBlockRequestValidator()
    {
        RuleFor(x => x.Key).NotEmpty().MaximumLength(100)
            .Matches(@"^[A-Za-z0-9][A-Za-z0-9._-]*$")
            .WithMessage("مفتاح الفقرة حروف إنجليزي وأرقام ونقط وشرطات بس");
        RuleFor(x => x.Locale).Must(v => v is null || ContentBlockRules.IsLocale(v))
            .WithMessage("اللغة لازم تكون ar أو en");
        RuleFor(x => x.Title).MaximumLength(200).WithMessage("العنوان أطول من ٢٠٠ حرف");
        RuleFor(x => x.BodyHtml).NotEmpty()
            .When(x => Locales.Normalize(x.Locale) == Locales.Arabic)
            .WithMessage("اكتب نص الفقرة بالعربي");
        RuleFor(x => x.VerificationStatus).Must(ContentBlockRules.IsStatus)
            .WithMessage("حالة التحقق لازم تكون Confirmed أو Probable أو Unverified");
    }
}

public sealed class UpdateContentBlockRequestValidator : AbstractValidator<UpdateContentBlockRequest>
{
    public UpdateContentBlockRequestValidator()
    {
        RuleFor(x => x.Title).MaximumLength(200).WithMessage("العنوان أطول من ٢٠٠ حرف");
        RuleFor(x => x.VerificationStatus).Must(ContentBlockRules.IsStatus)
            .WithMessage("حالة التحقق لازم تكون Confirmed أو Probable أو Unverified");
    }
}
