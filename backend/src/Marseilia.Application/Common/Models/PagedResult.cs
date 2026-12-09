namespace Marseilia.Application.Common.Models;

/// <summary>
/// The one pagination envelope in the API: items plus the page facts. Page size is
/// clamped to 60 by the query validator, never by the database.
/// </summary>
public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount)
{
    public int TotalPages => PageSize <= 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);

    public static PagedResult<T> Empty(int page, int pageSize) => new([], page, pageSize, 0);
}

/// <summary>Shared paging inputs. Every list endpoint takes these and nothing else for paging.</summary>
public record PagedQuery
{
    public const int MaxPageSize = 60;

    public int Page { get; init; } = 1;

    public int PageSize { get; init; } = 12;

    public int SafePage => Page < 1 ? 1 : Page;

    public int SafePageSize => PageSize switch
    {
        < 1 => 12,
        > MaxPageSize => MaxPageSize,
        _ => PageSize,
    };

    public int Skip => (SafePage - 1) * SafePageSize;
}
