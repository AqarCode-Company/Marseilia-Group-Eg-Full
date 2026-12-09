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

/// <summary>Needs Docker like the rest of this assembly; skips without it.</summary>
public sealed class AdminContentBlocksTests(MarseiliaApiFactory factory) : IClassFixture<MarseiliaApiFactory>
{
    private const string Url = "/api/v1/admin/content-blocks";

    private HttpClient Client(params string[] permissions)
    {
        var client = factory.CreateClient();
        var claims = new List<Claim> { new(JwtRegisteredClaimNames.Sub, "1") };
        claims.AddRange(permissions.Select(p => new Claim("perm", p)));
        var token = new JwtSecurityToken(
            "https://test.marseilia.local", "https://test.marseilia.local", claims,
            expires: DateTime.UtcNow.AddMinutes(10),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(new string('k', 64))), SecurityAlgorithms.HmacSha256));
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", new JwtSecurityTokenHandler().WriteToken(token));
        return client;
    }

    private static string UniqueKey() => "test." + Guid.NewGuid().ToString("N")[..12];

    [Fact]
    public async Task Anonymous_IsUnauthorized_AndWithoutPermission_IsForbidden()
    {
        SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;

        (await factory.CreateClient().GetAsync(Url, ct)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await Client().GetAsync(Url, ct)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
        (await Client("properties.read").PostAsJsonAsync(Url,
            new { key = UniqueKey(), locale = "ar", bodyHtml = "<p>x</p>" }, ct)).StatusCode.ShouldBe(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task Authorised_CanListReadCreateUpdateAndDelete()
    {
        SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;
        var admin = Client("settings.manage");
        var key = UniqueKey();

        var list = await admin.GetAsync(Url, ct);
        list.StatusCode.ShouldBe(HttpStatusCode.OK);

        var created = await admin.PostAsJsonAsync(Url,
            new { key, locale = "ar", title = "عنوان", bodyHtml = "<p>نص</p>", isPublished = false }, ct);
        created.StatusCode.ShouldBe(HttpStatusCode.Created);
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>(ct)).GetProperty("id").GetInt32();

        (await admin.GetAsync($"{Url}/{id}", ct)).StatusCode.ShouldBe(HttpStatusCode.OK);

        var updated = await admin.PutAsJsonAsync($"{Url}/{id}",
            new { key, title = "جديد", bodyHtml = "<p>جديد</p>", isPublished = true }, ct);
        updated.StatusCode.ShouldBe(HttpStatusCode.OK);

        var renamed = await admin.PutAsJsonAsync($"{Url}/{id}",
            new { key = key + "x", bodyHtml = "<p>x</p>", isPublished = true }, ct);
        renamed.StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);

        (await admin.DeleteAsync($"{Url}/{id}", ct)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
        (await admin.GetAsync($"{Url}/{id}", ct)).StatusCode.ShouldBe(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Create_DuplicateKey_IsConflict_AndMissingArabicBody_Is422()
    {
        SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;
        var admin = Client("settings.manage");
        var key = UniqueKey();
        var body = new { key, locale = "ar", bodyHtml = "<p>x</p>" };

        (await admin.PostAsJsonAsync(Url, body, ct)).StatusCode.ShouldBe(HttpStatusCode.Created);
        (await admin.PostAsJsonAsync(Url, body, ct)).StatusCode.ShouldBe(HttpStatusCode.Conflict);
        (await admin.PostAsJsonAsync(Url, new { key = UniqueKey(), locale = "ar", bodyHtml = "" }, ct))
            .StatusCode.ShouldBe(HttpStatusCode.UnprocessableEntity);
    }

    [Fact]
    public async Task PublicSite_ShowsOnlyPublishedBlocks_AndSeededRowsAreUnchanged()
    {
        SkipIfUnavailable();
        var ct = TestContext.Current.CancellationToken;
        var admin = Client("settings.manage");
        var key = UniqueKey();
        var publicClient = factory.CreateClient();

        string Keys(JsonElement site) => string.Join(",", site.GetProperty("content").EnumerateArray()
            .Select(c => c.GetProperty("key").GetString()));

        var before = await publicClient.GetFromJsonAsync<JsonElement>("/api/v1/public/site", ct);
        Keys(before).ShouldContain("about.intro");

        await admin.PostAsJsonAsync(Url, new { key, locale = "ar", bodyHtml = "<p>draft</p>", isPublished = false }, ct);
        var draft = await publicClient.GetFromJsonAsync<JsonElement>("/api/v1/public/site", ct);
        Keys(draft).ShouldNotContain(key);
        draft.GetProperty("content").GetRawText().ShouldBe(before.GetProperty("content").GetRawText());
    }

    private void SkipIfUnavailable()
    {
        if (!factory.IsAvailable)
        {
            Assert.Skip(factory.SkipReason ?? "Docker is not available.");
        }
    }
}
