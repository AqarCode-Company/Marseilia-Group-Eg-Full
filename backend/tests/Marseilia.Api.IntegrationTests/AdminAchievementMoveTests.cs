using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.IdentityModel.Tokens;
using Shouldly;

namespace Marseilia.Api.IntegrationTests;

/// <summary>
/// Reordering used to throw: the neighbour lookup compared names with string.CompareOrdinal inside
/// the Where, which EF Core cannot translate, so every move answered 500 and nothing moved. These
/// tests call the endpoint the dashboard calls and check the rows actually swapped places, because a
/// 200 alone would have passed while the order stayed put. Needs Docker like the rest of the
/// assembly; skips without it.
/// </summary>
public sealed class AdminAchievementMoveTests(MarseiliaApiFactory factory) : IClassFixture<MarseiliaApiFactory>
{
    private const string Url = "/api/v1/admin/achievements";

    private HttpClient Client()
    {
        var client = factory.CreateClient();
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, "1"),
            new("perm", "settings.manage"),
        };
        var token = new JwtSecurityToken(
            "https://test.marseilia.local", "https://test.marseilia.local", claims,
            expires: DateTime.UtcNow.AddMinutes(10),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(new string('k', 64))), SecurityAlgorithms.HmacSha256));
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", new JwtSecurityTokenHandler().WriteToken(token));
        return client;
    }

    [Fact]
    public async Task MoveUp_SwapsTheRowWithTheOneDrawnAboveIt()
    {
        SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;
        var client = Client();

        var first = await CreateAsync(client, "ألف " + Suffix(), 10, ct);
        var second = await CreateAsync(client, "باء " + Suffix(), 11, ct);
        var third = await CreateAsync(client, "جيم " + Suffix(), 12, ct);

        var before = await OrderOfAsync(client, [first, second, third], ct);
        before.Count.ShouldBe(3);

        var moving = before[1];
        var response = await client.PostAsJsonAsync($"{Url}/{moving.Id}/move", new { moveUp = true }, ct);
        response.StatusCode.ShouldBe(HttpStatusCode.OK, await response.Content.ReadAsStringAsync(ct));

        var after = await OrderOfAsync(client, [first, second, third], ct);
        after.Select(row => row.Id).ShouldBe([before[1].Id, before[0].Id, before[2].Id]);
        after[0].SortOrder.ShouldBe(before[0].SortOrder);
        after[1].SortOrder.ShouldBe(before[1].SortOrder);
    }

    [Fact]
    public async Task MoveUp_WhenTwoRowsShareASortOrder_PutsTheMovedRowAboveItsNeighbour()
    {
        SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;
        var client = Client();

        // Same sort order, so only the name decides which one is drawn first: the branch that threw.
        var a = await CreateAsync(client, "ألف " + Suffix(), 20, ct);
        var b = await CreateAsync(client, "باء " + Suffix(), 20, ct);

        var before = await OrderOfAsync(client, [a, b], ct);
        before.Count.ShouldBe(2);
        before[0].SortOrder.ShouldBe(before[1].SortOrder);

        var moving = before[1];
        var response = await client.PostAsJsonAsync($"{Url}/{moving.Id}/move", new { moveUp = true }, ct);
        response.StatusCode.ShouldBe(HttpStatusCode.OK, await response.Content.ReadAsStringAsync(ct));

        var after = await OrderOfAsync(client, [a, b], ct);
        after.Select(row => row.Id).ShouldBe([before[1].Id, before[0].Id]);
        after[0].SortOrder.ShouldBeLessThan(after[1].SortOrder);
    }

    [Fact]
    public async Task MoveDown_AtTheBottomOfTheList_LeavesTheOrderAlone()
    {
        SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;
        var client = Client();

        var a = await CreateAsync(client, "ألف " + Suffix(), 30, ct);
        var b = await CreateAsync(client, "باء " + Suffix(), 31, ct);

        var before = await OrderOfAsync(client, [a, b], ct);
        var response = await client.PostAsJsonAsync($"{Url}/{before[1].Id}/move", new { moveUp = false }, ct);
        response.StatusCode.ShouldBe(HttpStatusCode.OK, await response.Content.ReadAsStringAsync(ct));

        (await OrderOfAsync(client, [a, b], ct)).Select(row => row.Id).ShouldBe(before.Select(row => row.Id));
    }

    private static string Suffix() => Guid.NewGuid().ToString("N")[..6];

    private async Task<int> CreateAsync(HttpClient client, string nameAr, short sortOrder, CancellationToken ct)
    {
        var created = await client.PostAsJsonAsync(
            Url,
            new { nameAr, sortOrder, verificationStatus = "Confirmed" },
            ct);
        created.StatusCode.ShouldBe(
            HttpStatusCode.Created,
            await created.Content.ReadAsStringAsync(ct));
        return (await created.Content.ReadFromJsonAsync<JsonElement>(ct)).GetProperty("id").GetInt32();
    }

    /// <summary>The rows as the list endpoint draws them, limited to the ones this test created.</summary>
    private static async Task<List<(int Id, short SortOrder)>> OrderOfAsync(
        HttpClient client,
        int[] ids,
        CancellationToken ct)
    {
        var rows = await client.GetFromJsonAsync<JsonElement>(Url, ct);
        return rows.EnumerateArray()
            .Where(row => ids.Contains(row.GetProperty("id").GetInt32()))
            .Select(row => (row.GetProperty("id").GetInt32(), row.GetProperty("sortOrder").GetInt16()))
            .ToList();
    }

    private void SkipIfUnavailable()
    {
        if (!factory.IsAvailable)
        {
            Assert.Skip(factory.SkipReason ?? "Docker is not available.");
        }
    }
}
