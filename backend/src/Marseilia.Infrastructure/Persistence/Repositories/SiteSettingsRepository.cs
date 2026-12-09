using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Content;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace Marseilia.Infrastructure.Persistence.Repositories;

/// <summary>
/// Settings change once a month and are read on every request, so they sit in a
/// five-minute memory cache that a settings write evicts.
/// </summary>
public sealed class SiteSettingsRepository(MarseiliaDbContext db, IMemoryCache cache) : ISiteSettingsRepository
{
    private const string CacheKey = "site-settings:all";

    public async Task<IReadOnlyList<SiteSetting>> GetAsync(bool publicOnly, CancellationToken cancellationToken)
    {
        var all = await GetAllCachedAsync(cancellationToken);
        return publicOnly ? all.Where(s => s.IsPublic).ToList() : all;
    }

    public async Task<IReadOnlyList<SiteSetting>> GetGroupAsync(string group, CancellationToken cancellationToken)
    {
        var all = await GetAllCachedAsync(cancellationToken);
        return all.Where(s => string.Equals(s.GroupName, group, StringComparison.OrdinalIgnoreCase)).ToList();
    }

    /// <summary>
    /// One key in the language asked for, falling back to the Arabic source when that language
    /// has no row or the row is blank.
    /// </summary>
    public async Task<SiteSetting?> GetAsync(string key, CancellationToken cancellationToken, string? locale = null)
    {
        var all = await GetAllCachedAsync(cancellationToken);
        var wanted = Locales.Normalize(locale);
        var rows = all.Where(s => string.Equals(s.SettingKey, key, StringComparison.OrdinalIgnoreCase)).ToList();
        return rows.FirstOrDefault(s => s.Locale == wanted && !string.IsNullOrWhiteSpace(s.ValueText))
               ?? rows.FirstOrDefault(s => s.Locale == Locales.Arabic)
               ?? rows.FirstOrDefault();
    }

    public async Task UpsertAsync(IEnumerable<SiteSetting> settings, CancellationToken cancellationToken)
    {
        foreach (var setting in settings)
        {
            var entry = await db.SiteSettings.FirstOrDefaultAsync(
                s => s.SettingKey == setting.SettingKey && s.Locale == setting.Locale, cancellationToken);
            if (entry is null)
            {
                await db.SiteSettings.AddAsync(setting, cancellationToken);
                continue;
            }

            entry.ValueText = setting.ValueText;
            entry.VerificationStatus = setting.VerificationStatus;
            entry.UpdatedAtUtc = setting.UpdatedAtUtc;
            entry.UpdatedByUserId = setting.UpdatedByUserId;
        }

        cache.Remove(CacheKey);
    }

    private async Task<IReadOnlyList<SiteSetting>> GetAllCachedAsync(CancellationToken cancellationToken)
    {
        if (cache.TryGetValue(CacheKey, out IReadOnlyList<SiteSetting>? cached) && cached is not null)
        {
            return cached;
        }

        var rows = await db.SiteSettings.AsNoTracking().ToListAsync(cancellationToken);
        cache.Set(CacheKey, (IReadOnlyList<SiteSetting>)rows, TimeSpan.FromMinutes(5));
        return rows;
    }
}
