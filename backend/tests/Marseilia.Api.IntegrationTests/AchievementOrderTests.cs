using Marseilia.Infrastructure.Persistence;
using Marseilia.Infrastructure.Persistence.Repositories;
using Microsoft.EntityFrameworkCore;
using Shouldly;

namespace Marseilia.Api.IntegrationTests;

/// <summary>
/// The ordering the achievements list and the reorder both depend on, checked without a database.
///
/// The live host answered 500 to every move because string.CompareOrdinal sat inside the Where and
/// EF Core cannot translate it. Translation happens when the query is built, so ToQueryString is
/// enough to catch that: a comparison that cannot be translated throws here instead of on the
/// server. No Docker needed, so this one runs everywhere.
/// </summary>
public sealed class AchievementOrderTests
{
    private static MarseiliaDbContext Context()
    {
        // Never opened: the point is to build the query, which is when EF decides what it can
        // translate. An unreachable server keeps a mistake from turning into a passing test.
        var options = new DbContextOptionsBuilder<MarseiliaDbContext>()
            .UseSqlServer(
                "Server=unavailable;Database=marseilia;User Id=sa;Password=unavailable;TrustServerCertificate=True")
            .Options;
        return new MarseiliaDbContext(options);
    }

    [Fact]
    public void TheNeighbourQuery_Translates_AndWalksTheListOrder()
    {
        using var db = Context();

        var up = AchievementOrder
            .Neighbour(db.Achievements.Where(a => !a.IsDeleted), 3, "باء", 7, moveUp: true)
            .ToQueryString();
        var down = AchievementOrder
            .Neighbour(db.Achievements.Where(a => !a.IsDeleted), 3, "باء", 7, moveUp: false)
            .ToQueryString();

        // The name comparison has to reach SQL as a plain comparison in the column's collation,
        // which is the comparison ORDER BY uses. An ordinal comparison never gets this far.
        up.ShouldContain("[NameAr] < @");
        down.ShouldContain("[NameAr] > @");

        // Walking up means walking the same order backwards, and the id breaks the last tie.
        up.ShouldContain("[SortOrder] DESC");
        up.ShouldContain("[NameAr] DESC");
        up.ShouldContain("[Id] DESC");
        down.ShouldContain("[SortOrder],");
        down.ShouldContain("[NameAr],");
        down.ShouldContain("[Id]");
    }

    [Fact]
    public void TheListAndTheNeighbourLookup_UseTheSameOrder()
    {
        using var db = Context();

        var list = AchievementOrder
            .InDisplayOrder(db.Achievements.Where(a => !a.IsDeleted))
            .ToQueryString();

        list.ShouldContain("ORDER BY [a].[SortOrder], [a].[NameAr], [a].[Id]");
    }
}
