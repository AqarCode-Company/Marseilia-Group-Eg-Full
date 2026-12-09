using Marseilia.Domain.Content;

namespace Marseilia.Application.Common.Ports;

/// <summary>Admin access to every content block, published or not. The public read stays on <see cref="ISiteContentRepository"/>.</summary>
public interface IContentBlockRepository
{
    Task<IReadOnlyList<ContentBlock>> ListAsync(string? key, CancellationToken cancellationToken);

    Task<ContentBlock?> GetAsync(int id, CancellationToken cancellationToken);

    Task<ContentBlock?> FindAsync(string key, string locale, CancellationToken cancellationToken);

    Task<bool> HasOtherLocalesAsync(string key, string locale, CancellationToken cancellationToken);

    Task AddAsync(ContentBlock block, CancellationToken cancellationToken);

    void Remove(ContentBlock block);
}
