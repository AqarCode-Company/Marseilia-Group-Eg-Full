using Marseilia.Domain.Properties;

namespace Marseilia.Application.Common.Ports;

/// <summary>Write-side access to properties. Reads go through <see cref="IPropertyReadModel"/>.</summary>
public interface IPropertyRepository
{
    Task<Property?> GetForUpdateAsync(long id, CancellationToken cancellationToken);

    Task<Property?> GetBySlugOrReferenceAsync(string slugOrReference, CancellationToken cancellationToken);

    Task<bool> SlugExistsAsync(string slug, CancellationToken cancellationToken);

    Task AddAsync(Property property, CancellationToken cancellationToken);

    Task<IReadOnlyList<PropertyStatusHistory>> GetPriceHistoryAsync(long propertyId, int take, CancellationToken cancellationToken);

    Task<bool> HasOpenLeadsOrDealAsync(long propertyId, CancellationToken cancellationToken);
}
