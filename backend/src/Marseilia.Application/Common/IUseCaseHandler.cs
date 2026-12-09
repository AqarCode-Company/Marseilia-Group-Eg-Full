using Marseilia.Domain.Common;

namespace Marseilia.Application.Common;

/// <summary>
/// A use case: request in, <see cref="Result{T}"/> out. Validation and logging wrap
/// it as decorators, so a handler body stays about the business rule.
/// </summary>
public interface IUseCaseHandler<in TRequest, TResponse>
{
    Task<Result<TResponse>> HandleAsync(TRequest request, CancellationToken cancellationToken);
}
