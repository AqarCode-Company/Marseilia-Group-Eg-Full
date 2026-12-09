using FluentValidation;

namespace Marseilia.Application.Features.Projects.Admin;

internal static class ProjectRules
{
    public static readonly string[] Statuses = ["planned", "under_construction", "ready", "unverified"];
    public static readonly string[] VerificationStatuses =
        ["Confirmed", "Probable", "Possible", "Observed", "Unverified", "NotPublished"];

    public static bool IsStatus(string? v) => v is null || Statuses.Contains(v);

    public static bool IsVerificationStatus(string? v) => v is null || VerificationStatuses.Contains(v);
}

public sealed class CreateProjectRequestValidator : AbstractValidator<CreateProjectRequest>
{
    public CreateProjectRequestValidator()
    {
        RuleFor(x => x.Slug).NotEmpty().MaximumLength(160)
            .Matches(@"^[a-z0-9]+(-[a-z0-9]+)*$")
            .WithMessage("العنوان اللاتيني للمشروع حروف إنجليزي صغيرة وأرقام وشرطات بس");
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(200).WithMessage("اسم المشروع بالعربي مطلوب");
        RuleFor(x => x.NameEn).MaximumLength(200);
        RuleFor(x => x.Status).Must(ProjectRules.IsStatus)
            .WithMessage("حالة المشروع لازم تكون planned أو under_construction أو ready أو unverified");
        RuleFor(x => x.VerificationStatus).Must(ProjectRules.IsVerificationStatus)
            .WithMessage("حالة التحقق مش معروفة");
    }
}

public sealed class UpdateProjectRequestValidator : AbstractValidator<UpdateProjectRequest>
{
    public UpdateProjectRequestValidator()
    {
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(200).WithMessage("اسم المشروع بالعربي مطلوب");
        RuleFor(x => x.NameEn).MaximumLength(200);
        RuleFor(x => x.Status).Must(ProjectRules.IsStatus)
            .WithMessage("حالة المشروع لازم تكون planned أو under_construction أو ready أو unverified");
        RuleFor(x => x.VerificationStatus).Must(ProjectRules.IsVerificationStatus)
            .WithMessage("حالة التحقق مش معروفة");
    }
}
