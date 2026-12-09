using Delta.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.MsSql;

namespace Delta.Api.IntegrationTests;

/// <summary>
/// A real SQL Server per test run through Testcontainers, migrated from the EF model.
/// The in-memory provider is never used: a test that passes in memory and fails on SQL
/// Server is worse than no test.
/// </summary>
public sealed class DeltaApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    // Built inside InitializeAsync, not here: the builder pings Docker in its constructor, and a
    // field initializer that throws fails every test in the assembly instead of skipping it.
    private MsSqlContainer? _database;

    public DeltaApiFactory()
    {
        // Program reads its options while the builder is still being configured, before the
        // extra configuration sources below are attached. Environment variables are read by the
        // default provider at that point, so the test values go in there.
        Environment.SetEnvironmentVariable("Jwt__SigningKey", new string('k', 64));
        Environment.SetEnvironmentVariable("Jwt__Issuer", "https://test.delta.local");
        Environment.SetEnvironmentVariable("Jwt__Audience", "https://test.delta.local");
        Environment.SetEnvironmentVariable("Hangfire__Enabled", "false");
        Environment.SetEnvironmentVariable("Storage__Provider", "Local");
        Environment.SetEnvironmentVariable("Storage__LocalRoot", Path.Combine(Path.GetTempPath(), "delta-test-media"));
        Environment.SetEnvironmentVariable(
            "ConnectionStrings__DeltaDb",
            "Server=unavailable;Database=delta;User Id=sa;Password=unavailable;TrustServerCertificate=True");
    }

    public bool IsAvailable { get; private set; }

    public string? SkipReason { get; private set; }

    public async ValueTask InitializeAsync()
    {
        try
        {
            _database = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2022-latest")
                .WithImage("mcr.microsoft.com/mssql/server:2022-latest")
                .Build();

            await _database.StartAsync();

            using var scope = Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<DeltaDbContext>();
            await db.Database.MigrateAsync();

            Environment.SetEnvironmentVariable("ConnectionStrings__DeltaDb", _database.GetConnectionString());
            IsAvailable = true;
        }
        catch (Exception ex)
        {
            SkipReason = $"Docker or SQL Server is not available: {ex.Message}";
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.ConfigureAppConfiguration((_, configuration) =>
        {
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DeltaDb"] = _database?.GetConnectionString()
                    ?? "Server=unavailable;Database=delta;User Id=sa;Password=unavailable;TrustServerCertificate=True",
                ["Jwt:SigningKey"] = new string('k', 64),
                ["Jwt:Issuer"] = "https://test.delta.local",
                ["Jwt:Audience"] = "https://test.delta.local",
                ["Hangfire:Enabled"] = "false",
                ["Storage:Provider"] = "Local",
                ["Storage:LocalRoot"] = Path.Combine(Path.GetTempPath(), "delta-test-media"),
            });
        });
    }

    public override async ValueTask DisposeAsync()
    {
        if (_database is not null)
        {
            await _database.DisposeAsync();
        }

        await base.DisposeAsync();
    }
}
