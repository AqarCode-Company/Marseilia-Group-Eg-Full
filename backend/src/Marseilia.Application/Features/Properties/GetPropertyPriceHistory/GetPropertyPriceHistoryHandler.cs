using Marseilia.Application.Common;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Properties;

namespace Marseilia.Application.Features.Properties.GetPropertyPriceHistory;

public sealed record PriceChangeResponse(
    DateTimeOffset ChangedAt,
    decimal? OldPrice,
    decimal? NewPrice,
    string? OldStatus,
    string? NewStatus,
    string? Note,
    int? ChangedByUserId,
    string? ChangedByUserName);

/// <summary>Newest first, capped at 20 rows: this is a panel, not an export.</summary>
public sealed class GetPropertyPriceHistoryHandler(IPropertyRepository properties, IAdminReadModel readModel)
    : IUseCaseHandler<long, IReadOnlyList<PriceChangeResponse>>
{
    private const int MaxRows = 20;

    public async Task<Result<IReadOnlyList<PriceChangeResponse>>> HandleAsync(
        long request,
        CancellationToken cancellationToken)
    {
        var property = await properties.GetForUpdateAsync(request, cancellationToken);
        if (property is null)
        {
            return Result<IReadOnlyList<PriceChangeResponse>>.Failure(PropertyErrors.NotFound);
        }

        var history = await properties.GetPriceHistoryAsync(request, MaxRows, cancellationToken);

        // The row stores who changed it as an id. "Who dropped the price" is the question this
        // screen exists to answer, so the id is resolved to a name here rather than left to the page.
        var userIds = history
            .Where(h => h.ChangedByUserId.HasValue)
            .Select(h => h.ChangedByUserId!.Value)
            .Distinct()
            .ToList();

        var names = await readModel.GetUserNamesAsync(userIds, cancellationToken);

        IReadOnlyList<PriceChangeResponse> response = history
            .Select(h => new PriceChangeResponse(
                h.ChangedAtUtc,
                h.OldPrice,
                h.NewPrice,
                h.OldStatus?.ToCode(),
                h.NewStatus?.ToCode(),
                h.Note,
                h.ChangedByUserId,
                h.ChangedByUserId is { } userId && names.TryGetValue(userId, out var name) ? name : null))
            .ToList();

        return Result<IReadOnlyList<PriceChangeResponse>>.Success(response);
    }
}
