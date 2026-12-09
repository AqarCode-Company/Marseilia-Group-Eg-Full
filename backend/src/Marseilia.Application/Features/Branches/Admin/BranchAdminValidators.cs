using FluentValidation;

namespace Marseilia.Application.Features.Branches.Admin;

internal static class BranchRules
{
    public static readonly string[] Kinds = ["corporate", "own_office"];
    public static readonly string[] Statuses = ["Confirmed", "Probable", "Unverified"];

    public static bool IsKind(string? v) => v is null || Kinds.Contains(v);

    public static bool IsStatus(string? v) => v is null || Statuses.Contains(v);

    /// <summary>A coordinate without its pair is a pin with no place: the table refuses it too.</summary>
    public static bool BothOrNeither(decimal? lat, decimal? lng) => lat.HasValue == lng.HasValue;
}

public sealed class CreateBranchRequestValidator : AbstractValidator<CreateBranchRequest>
{
    public CreateBranchRequestValidator()
    {
        RuleFor(x => x.Slug).NotEmpty().MaximumLength(160)
            .Matches(@"^[a-z0-9]+(-[a-z0-9]+)*$")
            .WithMessage("العنوان اللاتيني للفرع حروف إنجليزي صغيرة وأرقام وشرطات بس");
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(160).WithMessage("اسم الفرع بالعربي مطلوب");
        RuleFor(x => x.Kind).Must(BranchRules.IsKind).WithMessage("نوع الفرع لازم يكون corporate أو own_office");
        RuleFor(x => x.VerificationStatus).Must(BranchRules.IsStatus)
            .WithMessage("حالة التحقق لازم تكون Confirmed أو Probable أو Unverified");
        RuleFor(x => x).Must(x => BranchRules.BothOrNeither(x.Latitude, x.Longitude))
            .WithMessage("الإحداثيات لازم تكون خط الطول والعرض مع بعض أو مفيش خالص");
        RuleFor(x => x.Phone).MaximumLength(40).WithMessage("رقم التليفون أطول من ٤٠ حرف");
    }
}

public sealed class UpdateBranchRequestValidator : AbstractValidator<UpdateBranchRequest>
{
    public UpdateBranchRequestValidator()
    {
        RuleFor(x => x.NameAr).NotEmpty().MaximumLength(160).WithMessage("اسم الفرع بالعربي مطلوب");
        RuleFor(x => x.Kind).Must(BranchRules.IsKind).WithMessage("نوع الفرع لازم يكون corporate أو own_office");
        RuleFor(x => x.VerificationStatus).Must(BranchRules.IsStatus)
            .WithMessage("حالة التحقق لازم تكون Confirmed أو Probable أو Unverified");
        RuleFor(x => x).Must(x => BranchRules.BothOrNeither(x.Latitude, x.Longitude))
            .WithMessage("الإحداثيات لازم تكون خط الطول والعرض مع بعض أو مفيش خالص");
    }
}
