using Marseilia.Domain.Content;

namespace Marseilia.Application.Common.Ports;

public interface ISiteSettingsRepository
{
    Task<IReadOnlyList<SiteSetting>> GetAsync(bool publicOnly, CancellationToken cancellationToken);

    Task<IReadOnlyList<SiteSetting>> GetGroupAsync(string group, CancellationToken cancellationToken);

    Task<SiteSetting?> GetAsync(string key, CancellationToken cancellationToken, string? locale = null);

    Task UpsertAsync(IEnumerable<SiteSetting> settings, CancellationToken cancellationToken);
}
