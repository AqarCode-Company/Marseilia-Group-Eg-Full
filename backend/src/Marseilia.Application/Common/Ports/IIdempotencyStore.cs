namespace Marseilia.Application.Common.Ports;

/// <summary>
/// Short-lived key store for POST /public/inquiries. Process-local in v1 (one API
/// instance); a second instance means a Redis implementation with the same contract.
/// </summary>
public interface IIdempotencyStore
{
    Task<T?> GetAsync<T>(string key, CancellationToken cancellationToken);

    Task SetAsync<T>(string key, T value, TimeSpan timeToLive, CancellationToken cancellationToken);
}
