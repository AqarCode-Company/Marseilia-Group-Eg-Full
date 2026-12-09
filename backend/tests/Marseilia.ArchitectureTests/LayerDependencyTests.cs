using System.Reflection;
using Marseilia.Application.Common;
using Marseilia.Domain.Properties;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NetArchTest.Rules;
using Shouldly;
using TestResult = NetArchTest.Rules.TestResult;

namespace Marseilia.ArchitectureTests;

/// <summary>
/// The dependency rule as a test, not a paragraph. A wrong reference fails the build
/// here even when it compiles, which is the only way the rule survives a deadline.
/// </summary>
public sealed class LayerDependencyTests
{
    private static readonly Assembly Domain = typeof(Property).Assembly;

    private static readonly Assembly Application = typeof(IUseCaseHandler<,>).Assembly;

    private static readonly Assembly Api = typeof(Marseilia.Api.Auth.Permissions).Assembly;

    [Fact]
    public void Domain_ShouldNotDependOnAnyOtherLayerOrFramework()
    {
        var result = Types.InAssembly(Domain)
            .ShouldNot().HaveDependencyOnAny(
                "Microsoft.EntityFrameworkCore",
                "Microsoft.AspNetCore",
                "Microsoft.Extensions.DependencyInjection",
                "Marseilia.Application",
                "Marseilia.Infrastructure",
                "Marseilia.Api")
            .GetResult();

        result.IsSuccessful.ShouldBeTrue(Failure(result));
    }

    [Fact]
    public void Application_ShouldNotDependOnEntityFrameworkOrAspNet()
    {
        var result = Types.InAssembly(Application)
            .ShouldNot().HaveDependencyOnAny(
                "Microsoft.EntityFrameworkCore",
                "Microsoft.AspNetCore",
                "Marseilia.Infrastructure",
                "Marseilia.Api")
            .GetResult();

        result.IsSuccessful.ShouldBeTrue(Failure(result));
    }

    [Fact]
    public void Controllers_ShouldNotUseTheDbContextDirectly()
    {
        var result = Types.InAssembly(Api)
            .That().Inherit(typeof(ControllerBase))
            .ShouldNot().HaveDependencyOn("Marseilia.Infrastructure.Persistence")
            .GetResult();

        result.IsSuccessful.ShouldBeTrue(Failure(result));
    }

    [Fact]
    public void UseCaseHandlers_ShouldBeNamedHandler()
    {
        var handlerInterface = typeof(IUseCaseHandler<,>);

        var offenders = Application.GetTypes()
            .Where(t => t is { IsClass: true, IsAbstract: false })
            .Where(t => t.GetInterfaces().Any(i =>
                i.IsGenericType && i.GetGenericTypeDefinition() == handlerInterface))
            .Where(t => !t.Name.Split('`')[0].EndsWith("Handler", StringComparison.Ordinal))
            .Select(t => t.Name)
            .ToList();

        offenders.ShouldBeEmpty($"Handlers not named *Handler: {string.Join(", ", offenders)}");
    }

    [Fact]
    public void AdminControllers_ShouldAllDeclareAPermissionPolicy()
    {
        var offenders = Api.GetTypes()
            .Where(t => typeof(ControllerBase).IsAssignableFrom(t) && !t.IsAbstract)
            .Where(t => t.GetCustomAttributes<RouteAttribute>()
                .Any(r => r.Template?.StartsWith("api/v1/admin", StringComparison.Ordinal) == true))
            .Where(t => string.IsNullOrEmpty(t.GetCustomAttribute<AuthorizeAttribute>()?.Policy))
            .Select(t => t.Name)
            .ToList();

        offenders.ShouldBeEmpty($"Admin controllers without a permission policy: {string.Join(", ", offenders)}");
    }

    private static string Failure(TestResult result) =>
        result.FailingTypeNames is null || result.FailingTypeNames.Count == 0
            ? "The dependency rule was broken."
            : $"Offending types: {string.Join(", ", result.FailingTypeNames)}";
}
