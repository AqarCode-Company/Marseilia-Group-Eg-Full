using Marseilia.Domain.Content;

namespace Marseilia.Application.Common.Ports;

/// <summary>Owner-editable paragraphs (about page, hero copy, services intro).</summary>
public interface ISiteContentRepository
{
    Task<IReadOnlyList<ContentBlock>> GetPublishedAsync(CancellationToken cancellationToken);
}
