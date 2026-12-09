using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;

namespace Marseilia.Application.Features.Auth.Me;

public sealed record GetMeQuery;

public sealed class MeHandler(IIdentityRepository identity, ICurrentUser currentUser)
    : IUseCaseHandler<GetMeQuery, AuthUserResponse>
{
    public async Task<Result<AuthUserResponse>> HandleAsync(GetMeQuery request, CancellationToken cancellationToken)
    {
        if (currentUser.UserId is null)
        {
            return Result<AuthUserResponse>.Failure(Error.Unauthenticated());
        }

        var user = await identity.GetByIdAsync(currentUser.UserId.Value, cancellationToken);
        if (user is null)
        {
            return Result<AuthUserResponse>.Failure(Error.Unauthenticated());
        }

        var roles = await identity.GetRolesAsync(user.Id, cancellationToken);
        var permissions = await identity.GetPermissionsAsync(user.Id, cancellationToken);
        var agentId = await identity.GetAgentIdAsync(user.Id, cancellationToken);

        return Result<AuthUserResponse>.Success(new AuthUserResponse(
            user.Id, user.FullName, user.Email, roles, permissions, user.MustChangePassword, agentId));
    }
}
