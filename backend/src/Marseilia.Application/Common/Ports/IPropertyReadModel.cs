using Marseilia.Application.Common.Models;
using Marseilia.Application.Features.Properties;

namespace Marseilia.Application.Common.Ports;

/// <summary>Read-side queries. They project straight to DTOs and never load entities.</summary>
public interface IPropertyReadModel
{
    Task<PagedResult<PropertySummaryResponse>> SearchPublishedAsync(
        PropertySearchQuery query,
        CancellationToken cancellationToken);

    Task<PropertyDetailResponse?> GetPublishedDetailAsync(string slugOrReference, CancellationToken cancellationToken);
}
