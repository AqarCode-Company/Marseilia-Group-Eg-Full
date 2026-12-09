using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Branches;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Branches;

/// <summary>
/// The public branch directory. No permission check: this is what the group publishes on its own
/// contact page, and the contact page of this site shows it.
/// </summary>
public sealed class ListBranchesHandler(IBranchRepository branches)
    : IUseCaseHandler<ListBranchesQuery, IReadOnlyList<BranchResponse>>
{
    public async Task<Result<IReadOnlyList<BranchResponse>>> HandleAsync(
        ListBranchesQuery request, CancellationToken cancellationToken)
    {
        var rows = await branches.GetPublishedAsync(cancellationToken);
        IReadOnlyList<BranchResponse> response = rows
            .Select(b => new BranchResponse(
                b.Id,
                b.Slug,
                b.Kind,
                b.NameAr,
                b.NameEn,
                b.AddressAr,
                b.AddressEn,
                b.Phone,
                b.PhoneAlt,
                b.PhoneAlt2,
                b.Fax,
                b.Mobile,
                b.Latitude,
                b.Longitude,
                b.VerificationStatus.ToCode(),
                b.SortOrder))
            .ToList();
        return Result<IReadOnlyList<BranchResponse>>.Success(response);
    }
}
