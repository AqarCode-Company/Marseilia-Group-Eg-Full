using Marseilia.Application.Common.Ports;
using Microsoft.Extensions.Caching.Memory;

namespace Marseilia.Infrastructure.Services;

/// <summary>
/// Process-local idempotency keys. v1 runs one API instance, so this is correct and
/// free; a second instance means a Redis implementation of the same port.
/// </summary>
public sealed class IdempotencyStore(IMemoryCache cache) : IIdempotencyStore
{
    public Task<T?> GetAsync<T>(string key, CancellationToken cancellationToken) =>
        Task.FromResult(cache.TryGetValue(key, out var value) && value is T typed ? typed : default);

    public Task SetAsync<T>(string key, T value, TimeSpan timeToLive, CancellationToken cancellationToken)
    {
        cache.Set(key, value, timeToLive);
        return Task.CompletedTask;
    }
}
