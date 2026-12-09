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
    int? ChangedByUserId);

/// <summary>Newest first, capped at 20 rows: this is a panel, not an export.</summary>
public sealed class GetPropertyPriceHistoryHandler(IPropertyRepository properties)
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

        IReadOnlyList<PriceChangeResponse> response = history
            .Select(h => new PriceChangeResponse(
                h.ChangedAtUtc,
                h.OldPrice,
                h.NewPrice,
                h.OldStatus?.ToCode(),
                h.NewStatus?.ToCode(),
                h.Note,
                h.ChangedByUserId))
            .ToList();

        return Result<IReadOnlyList<PriceChangeResponse>>.Success(response);
    }
}
