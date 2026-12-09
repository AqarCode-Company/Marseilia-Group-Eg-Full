using Marseilia.Domain.Common;
using FluentValidation;

namespace Marseilia.Application.Common;

/// <summary>
/// Runs every registered FluentValidation validator for the request before the
/// handler. A failure returns one 422 error carrying every field message, so the
/// Arabic wording lives in the validator and both apps read the same words.
/// </summary>
public sealed class ValidatingUseCaseHandler<TRequest, TResponse>(
    IUseCaseHandler<TRequest, TResponse> inner,
    IEnumerable<IValidator<TRequest>> validators) : IUseCaseHandler<TRequest, TResponse>
{
    public async Task<Result<TResponse>> HandleAsync(TRequest request, CancellationToken cancellationToken)
    {
        var validatorList = validators.ToList();
        if (validatorList.Count == 0)
        {
            return await inner.HandleAsync(request, cancellationToken);
        }

        var context = new ValidationContext<TRequest>(request);
        var results = await Task.WhenAll(validatorList.Select(v => v.ValidateAsync(context, cancellationToken)));
        var failures = results.SelectMany(r => r.Errors).Where(f => f is not null).ToList();

        if (failures.Count > 0)
        {
            var fields = failures
                .GroupBy(f => ToCamelCase(f.PropertyName))
                .ToDictionary(g => g.Key, g => g.Select(f => f.ErrorMessage).ToArray());

            var first = failures[0].ErrorMessage;
            return Result<TResponse>.Failure(
                new Error("validation_failed", first, fields));
        }

        return await inner.HandleAsync(request, cancellationToken);
    }

    private static string ToCamelCase(string propertyName)
    {
        if (string.IsNullOrEmpty(propertyName))
        {
            return string.Empty;
        }

        return char.ToLowerInvariant(propertyName[0]) + propertyName[1..];
    }
}
