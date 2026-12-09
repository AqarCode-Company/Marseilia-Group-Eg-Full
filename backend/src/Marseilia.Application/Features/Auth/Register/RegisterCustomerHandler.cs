using FluentValidation;
using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;

namespace Marseilia.Application.Features.Auth.Register;

/// <summary>A visitor creating their own account. No role is accepted from the request.</summary>
public sealed record RegisterCustomerRequest(string? FullName, string? Email, string? Phone, string? Password);

public sealed class RegisterCustomerValidator : AbstractValidator<RegisterCustomerRequest>
{
    public RegisterCustomerValidator()
    {
        RuleFor(x => x.FullName)
            .NotEmpty().WithMessage("اكتب اسمك بالكامل")
            .MinimumLength(3).WithMessage("الاسم قصير أوي، اكتب الاسم بالكامل");

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("اكتب الإيميل")
            .EmailAddress().WithMessage("الإيميل مش مكتوب صح");

        RuleFor(x => x.Phone)
            .NotEmpty().WithMessage("اكتب رقم الموبايل")
            .Matches(@"^(\+?20|0)?1[0125][0-9]{8}$").WithMessage("رقم الموبايل لازم يكون رقم مصري صحيح");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("اكتب كلمة السر")
            .MinimumLength(8).WithMessage("كلمة السر لازم 8 حروف على الأقل");
    }
}

/// <summary>
/// Creates a visitor account and signs it in, so the modal can go straight to the account state.
/// The account is given the Customer role, which carries no permissions at all.
/// </summary>
public sealed class RegisterCustomerHandler(
    IIdentityRepository identity,
    IPasswordHasher passwordHasher,
    ITokenService tokens,
    IUnitOfWork unitOfWork,
    IClock clock) : IUseCaseHandler<RegisterCustomerRequest, LoginResponse>
{
    private const string CustomerRoleCode = "Customer";
    private const string CustomerRoleNameAr = "عميل";
    private static readonly TimeSpan RefreshLifetime = TimeSpan.FromDays(30);

    public async Task<Result<LoginResponse>> HandleAsync(RegisterCustomerRequest request, CancellationToken cancellationToken)
    {
        var now = clock.UtcNow;
        var normalized = User.Normalize(request.Email!);

        if (await identity.FindByNormalizedEmailAsync(normalized, cancellationToken) is not null)
        {
            return Result<LoginResponse>.Failure(
                new Error("email_taken", "الإيميل ده مسجل عندنا قبل كده، جرّب تسجيل الدخول"));
        }

        var phone = ToE164(request.Phone ?? string.Empty);
        if (phone is not null && await identity.PhoneExistsAsync(phone, cancellationToken))
        {
            return Result<LoginResponse>.Failure(
                new Error("phone_taken", "الرقم ده مسجل عندنا قبل كده، جرّب تسجيل الدخول"));
        }

        var user = User.CreateCustomer(
            request.Email!,
            request.FullName!,
            phone,
            passwordHasher.Hash(request.Password!),
            now);

        await identity.AddUserAsync(user, cancellationToken);
        try
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }
        catch (Exception ex) when (ex.GetType().Name == "DbUpdateException")
        {
            // The email and phone columns are unique, so a second request for the same person can
            // still land between the checks above. Say so in words instead of a server error.
            return Result<LoginResponse>.Failure(
                new Error("email_taken", "الإيميل أو الرقم ده مسجل عندنا قبل كده، جرّب تسجيل الدخول"));
        }

        var roleId = await identity.EnsureRoleAsync(CustomerRoleCode, CustomerRoleNameAr, cancellationToken);
        await identity.AddUserRoleAsync(user.Id, roleId, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var roles = await identity.GetRolesAsync(user.Id, cancellationToken);
        var permissions = await identity.GetPermissionsAsync(user.Id, cancellationToken);

        var accessToken = tokens.CreateAccessToken(user, roles, permissions);
        var refresh = tokens.CreateRefreshToken();

        await identity.AddRefreshTokenAsync(
            new RefreshToken
            {
                UserId = user.Id,
                TokenHash = refresh.TokenHash,
                ExpiresAtUtc = now.Add(RefreshLifetime),
                CreatedAtUtc = now,
            },
            cancellationToken);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result<LoginResponse>.Success(new LoginResponse(
            accessToken.Token,
            accessToken.ExpiresInSeconds,
            new AuthUserResponse(user.Id, user.FullName, user.Email, roles, permissions, user.MustChangePassword, null),
            refresh.RawToken,
            now.Add(RefreshLifetime)));
    }

    private static string? ToE164(string phone)
    {
        var digits = new string(phone.Where(char.IsDigit).ToArray());
        if (digits.StartsWith("0020")) digits = digits[4..];
        else if (digits.StartsWith("20") && digits.Length >= 12) digits = digits[2..];
        if (digits.StartsWith('0')) digits = digits[1..];
        return digits.Length == 10 ? $"+20{digits}" : null;
    }
}
