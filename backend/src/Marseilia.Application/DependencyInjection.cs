using System.Reflection;
using Marseilia.Application.Common;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace Marseilia.Application;

public static class DependencyInjection
{
    /// <summary>
    /// Registers every use case in this assembly and wraps it in the validating
    /// decorator, so no handler can forget validation. Validators are found by
    /// assembly scan: adding a validator is one file, nothing else.
    /// </summary>
    public static IServiceCollection AddMarseiliaApplication(this IServiceCollection services)
    {
        var assembly = typeof(DependencyInjection).Assembly;

        services.AddValidatorsFromAssembly(assembly, includeInternalTypes: true);

        foreach (var implementation in assembly.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false }))
        {
            var contracts = implementation.GetInterfaces()
                .Where(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IUseCaseHandler<,>))
                .ToList();

            if (contracts.Count == 0)
            {
                continue;
            }

            services.AddScoped(implementation);

            foreach (var contract in contracts)
            {
                services.AddScoped(contract, provider =>
                {
                    var inner = provider.GetRequiredService(implementation);
                    var decoratorType = typeof(ValidatingUseCaseHandler<,>)
                        .MakeGenericType(contract.GetGenericArguments());
                    return ActivatorUtilities.CreateInstance(provider, decoratorType, inner);
                });
            }
        }

        return services;
    }

    /// <summary>Exposed for the architecture test: the assembly that owns use cases.</summary>
    public static Assembly ApplicationAssembly => typeof(DependencyInjection).Assembly;
}
