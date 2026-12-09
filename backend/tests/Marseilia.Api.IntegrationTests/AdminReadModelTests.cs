using System.Net;
using Marseilia.Application.Common.Ports;
using Marseilia.Application.Features.Admin;
using Marseilia.Application.Features.Crm;
using Microsoft.Extensions.DependencyInjection;
using Shouldly;

namespace Marseilia.Api.IntegrationTests;

/// <summary>
/// The reports and list queries are LINQ over the real schema, so the only honest test is
/// against SQL Server: an empty database still has to translate every projection and join.
/// Without Docker these skip, like the rest of the integration suite.
/// </summary>
public sealed class AdminReadModelTests(MarseiliaApiFactory factory) : IClassFixture<MarseiliaApiFactory>
{
    private static readonly DateTimeOffset Now = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    [Fact]
    public async Task Reports_OnAnEmptyDatabase_ReturnsEmptySetsInsteadOfThrowing()
    {
        SkipIfUnavailable();
        var readModel = ReadModel();

        var reports = await readModel.GetReportsAsync(Now, TestContext.Current.CancellationToken);

        reports.Pipeline.ShouldBeEmpty();
        reports.Agents.ShouldBeEmpty();
        reports.StaleListings.ShouldBeEmpty();
        reports.GeneratedAtUtc.ShouldBe(Now);
    }

    [Fact]
    public async Task PropertyList_OnAnEmptyDatabase_ReturnsAnEmptyPage()
    {
        SkipIfUnavailable();

        var page = await ReadModel().ListPropertiesAsync(new AdminPropertyListQuery(), TestContext.Current.CancellationToken);

        page.TotalCount.ShouldBe(0);
        page.Items.ShouldBeEmpty();
    }

    [Fact]
    public async Task LeadList_OnAnEmptyDatabase_ReturnsAnEmptyPage()
    {
        SkipIfUnavailable();

        var page = await ReadModel().ListLeadsAsync(new LeadListQuery(), TestContext.Current.CancellationToken);

        page.TotalCount.ShouldBe(0);
        page.Items.ShouldBeEmpty();
    }

    [Fact]
    public async Task LeadDetail_WhenTheLeadIsUnknown_ReturnsNull()
    {
        SkipIfUnavailable();

        var lead = await ReadModel().GetLeadAsync(999_999, TestContext.Current.CancellationToken);

        lead.ShouldBeNull();
    }

    [Fact]
    public async Task Reports_WithoutAToken_ReturnsUnauthorized()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/api/v1/admin/reports", TestContext.Current.CancellationToken);

        response.StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    private IAdminReadModel ReadModel()
    {
        var scope = factory.Services.CreateScope();
        return scope.ServiceProvider.GetRequiredService<IAdminReadModel>();
    }

    private void SkipIfUnavailable()
    {
        if (!factory.IsAvailable)
        {
            Assert.Skip(factory.SkipReason ?? "Docker is not available.");
        }
    }
}
