using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Branches;
using Marseilia.Domain.Common;
using Marseilia.Domain.Identity;

namespace Marseilia.Application.Features.Branches.Admin;

/// <summary>
/// The dashboard side of the branch directory. Same permission as settings and content blocks:
/// it is the office's own published information, not listing inventory.
/// </summary>
public sealed class ListBranchesAdminHandler(IBranchRepository branches, ICurrentUser currentUser)
    : IUseCaseHandler<ListBranchesAdminQuery, IReadOnlyList<BranchAdminResponse>>
{
    public async Task<Result<IReadOnlyList<BranchAdminResponse>>> HandleAsync(
        ListBranchesAdminQuery request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<IReadOnlyList<BranchAdminResponse>>.Failure(Error.Forbidden());
        }

        var rows = await branches.ListAllAsync(cancellationToken);
        return Result<IReadOnlyList<BranchAdminResponse>>.Success(
            rows.Select(BranchAdminResponse.From).ToList());
    }
}

public sealed class GetBranchHandler(IBranchRepository branches, ICurrentUser currentUser)
    : IUseCaseHandler<GetBranchQuery, BranchAdminResponse>
{
    public async Task<Result<BranchAdminResponse>> HandleAsync(
        GetBranchQuery request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<BranchAdminResponse>.Failure(Error.Forbidden());
        }

        var row = await branches.FindAsync(request.Id, cancellationToken);
        return row is null
            ? Result<BranchAdminResponse>.Failure(Error.NotFound())
            : Result<BranchAdminResponse>.Success(BranchAdminResponse.From(row));
    }
}

public sealed class CreateBranchHandler(
    IBranchRepository branches,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<CreateBranchRequest, BranchAdminResponse>
{
    public async Task<Result<BranchAdminResponse>> HandleAsync(
        CreateBranchRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<BranchAdminResponse>.Failure(Error.Forbidden());
        }

        var slug = request.Slug.Trim().ToLowerInvariant();
        if (await branches.SlugExistsAsync(slug, null, cancellationToken))
        {
            return Result<BranchAdminResponse>.Failure(
                Error.Duplicate($"الفرع {slug} موجود بالفعل"));
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<BranchAdminResponse>.Failure(codeRefusal);
        }

        var branch = new Branch
        {
            Slug = slug,
            Kind = request.Kind,
            NameAr = request.NameAr.Trim(),
            NameEn = Blank(request.NameEn),
            AddressAr = Blank(request.AddressAr),
            AddressEn = Blank(request.AddressEn),
            Phone = Blank(request.Phone),
            PhoneAlt = Blank(request.PhoneAlt),
            PhoneAlt2 = Blank(request.PhoneAlt2),
            Fax = Blank(request.Fax),
            Mobile = Blank(request.Mobile),
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            SourceUrl = Blank(request.SourceUrl),
            VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus),
            IsPublished = false,
            SortOrder = (short)Math.Clamp(request.SortOrder, 0, short.MaxValue),
            CreatedAtUtc = clock.UtcNow,
            UpdatedAtUtc = clock.UtcNow,
        };

        branches.Add(branch);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<BranchAdminResponse>.Success(BranchAdminResponse.From(branch));
    }

    private static string? Blank(string? v) => string.IsNullOrWhiteSpace(v) ? null : v.Trim();
}

public sealed class UpdateBranchHandler(
    IBranchRepository branches,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<UpdateBranchRequest, BranchAdminResponse>
{
    public async Task<Result<BranchAdminResponse>> HandleAsync(
        UpdateBranchRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<BranchAdminResponse>.Failure(Error.Forbidden());
        }

        var row = await branches.FindAsync(request.Id, cancellationToken);
        if (row is null)
        {
            return Result<BranchAdminResponse>.Failure(Error.NotFound());
        }

        var codeRefusal = VerificationCodeCheck.Check(request.VerificationStatus);
        if (codeRefusal is not null)
        {
            return Result<BranchAdminResponse>.Failure(codeRefusal);
        }

        row.Kind = request.Kind;
        row.NameAr = request.NameAr.Trim();
        row.NameEn = Blank(request.NameEn);
        row.AddressAr = Blank(request.AddressAr);
        row.AddressEn = Blank(request.AddressEn);
        row.Phone = Blank(request.Phone);
        row.PhoneAlt = Blank(request.PhoneAlt);
        row.PhoneAlt2 = Blank(request.PhoneAlt2);
        row.Fax = Blank(request.Fax);
        row.Mobile = Blank(request.Mobile);
        row.Latitude = request.Latitude;
        row.Longitude = request.Longitude;
        row.SourceUrl = Blank(request.SourceUrl);
        row.VerificationStatus = VerificationStatusCodes.FromCode(request.VerificationStatus);
        row.SortOrder = (short)Math.Clamp(request.SortOrder, 0, short.MaxValue);
        row.UpdatedAtUtc = clock.UtcNow;

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<BranchAdminResponse>.Success(BranchAdminResponse.From(row));
    }

    private static string? Blank(string? v) => string.IsNullOrWhiteSpace(v) ? null : v.Trim();
}

/// <summary>
/// Publishing is the one guarded move. An unverified office is not published: it may be a row
/// someone typed from memory, and the public page would present it as the group's own listing.
/// Withdrawing is always allowed, because taking something down should never be blocked.
/// </summary>
public sealed class SetBranchPublishedHandler(
    IBranchRepository branches,
    IUnitOfWork unitOfWork,
    IClock clock,
    ICurrentUser currentUser) : IUseCaseHandler<SetBranchPublishedRequest, BranchAdminResponse>
{
    public async Task<Result<BranchAdminResponse>> HandleAsync(
        SetBranchPublishedRequest request, CancellationToken cancellationToken)
    {
        if (!currentUser.Can(PermissionCodes.SettingsManage))
        {
            return Result<BranchAdminResponse>.Failure(Error.Forbidden());
        }

        var row = await branches.FindAsync(request.Id, cancellationToken);
        if (row is null)
        {
            return Result<BranchAdminResponse>.Failure(Error.NotFound());
        }

        if (request.Published && row.VerificationStatus == VerificationStatus.Unverified)
        {
            return Result<BranchAdminResponse>.Failure(Error.InvalidTransition(
                "الفرع ده لسه مش متأكدين منه، مينفعش ينشر"));
        }

        row.IsPublished = request.Published;
        row.UpdatedAtUtc = clock.UtcNow;
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result<BranchAdminResponse>.Success(BranchAdminResponse.From(row));
    }
}
