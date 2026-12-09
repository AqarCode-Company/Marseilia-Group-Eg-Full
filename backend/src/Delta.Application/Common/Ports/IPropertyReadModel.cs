using Delta.Application.Common.Models;
using Delta.Application.Features.Properties;

namespace Delta.Application.Common.Ports;

/// <summary>Read-side queries. They project straight to DTOs and never load entities.</summary>
public interface IPropertyReadModel
{
    Task<PagedResult<PropertySummaryResponse>> SearchPublishedAsync(
        PropertySearchQuery query,
        CancellationToken cancellationToken);

    Task<PropertyDetailResponse?> GetPublishedDetailAsync(string slugOrReference, CancellationToken cancellationToken);
}
