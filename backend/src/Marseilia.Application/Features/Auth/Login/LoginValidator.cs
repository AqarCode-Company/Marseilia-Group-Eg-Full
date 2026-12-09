using FluentValidation;

namespace Marseilia.Application.Features.Auth.Login;

/// <summary>
/// The messages a visitor sees when a field is empty. The handler still answers the same 401 for
/// a wrong password or an unknown email, so nothing here confirms which addresses exist.
/// </summary>
public sealed class LoginValidator : AbstractValidator<LoginRequest>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("اكتب الإيميل")
            .EmailAddress().WithMessage("الإيميل مش مكتوب صح");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("اكتب كلمة السر");
    }
}
