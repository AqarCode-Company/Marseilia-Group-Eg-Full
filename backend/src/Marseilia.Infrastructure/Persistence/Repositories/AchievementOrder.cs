using Marseilia.Domain.Achievements;

namespace Marseilia.Infrastructure.Persistence.Repositories;

/// <summary>
/// The one definition of the order the office sees, and of what "the row above" means in it.
///
/// The list and the neighbour lookup have to agree, or a move swaps with a row that is not the one
/// drawn next to it, so both go through here instead of writing their own OrderBy and comparison.
/// The order is sort order first, then the name, then the id: two rows can share a sort order and
/// can even share a name, and without the id the same pair could come back in either order between
/// two reads.
///
/// The comparison is <see cref="string.Compare(string, string)"/>, which SQL Server translates into
/// a plain name comparison in the column's collation - the same comparison its ORDER BY uses, so
/// "before" in the filter and "above" in the order are the same relation. CompareOrdinal is not
/// translatable at all (it threw on the live host) and would disagree with the drawn order even if
/// it were, because it compares code points instead of the database's collation.
/// </summary>
internal static class AchievementOrder
{
    /// <summary>The order the office sees, as the list screens draw it.</summary>
    internal static IOrderedQueryable<Achievement> InDisplayOrder(IQueryable<Achievement> achievements) =>
        achievements
            .OrderBy(a => a.SortOrder)
            .ThenBy(a => a.NameAr)
            .ThenBy(a => a.Id);

    /// <summary>The same order walked from the bottom, so the row above is the first one found.</summary>
    internal static IOrderedQueryable<Achievement> InReverseDisplayOrder(IQueryable<Achievement> achievements) =>
        achievements
            .OrderByDescending(a => a.SortOrder)
            .ThenByDescending(a => a.NameAr)
            .ThenByDescending(a => a.Id);

    /// <summary>The rows that sit above the given position in <see cref="InDisplayOrder"/>.</summary>
    internal static IQueryable<Achievement> Above(
        IQueryable<Achievement> achievements,
        short sortOrder,
        string nameAr,
        int id) =>
        achievements.Where(a =>
            a.SortOrder < sortOrder
            || (a.SortOrder == sortOrder
                && (string.Compare(a.NameAr, nameAr) < 0 || (a.NameAr == nameAr && a.Id < id))));

    /// <summary>The rows that sit below the given position in <see cref="InDisplayOrder"/>.</summary>
    internal static IQueryable<Achievement> Below(
        IQueryable<Achievement> achievements,
        short sortOrder,
        string nameAr,
        int id) =>
        achievements.Where(a =>
            a.SortOrder > sortOrder
            || (a.SortOrder == sortOrder
                && (string.Compare(a.NameAr, nameAr) > 0 || (a.NameAr == nameAr && a.Id > id))));

    /// <summary>
    /// The row drawn directly above (<paramref name="moveUp"/>) or below the given position, still
    /// in the order the list draws it, or nothing when the row is already at that edge.
    /// </summary>
    internal static IQueryable<Achievement> Neighbour(
        IQueryable<Achievement> achievements,
        short sortOrder,
        string nameAr,
        int id,
        bool moveUp) =>
        moveUp
            ? InReverseDisplayOrder(Above(achievements, sortOrder, nameAr, id))
            : InDisplayOrder(Below(achievements, sortOrder, nameAr, id));
}
