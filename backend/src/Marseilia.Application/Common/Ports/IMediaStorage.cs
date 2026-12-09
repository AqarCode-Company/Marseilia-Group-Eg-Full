namespace Marseilia.Application.Common.Ports;

/// <summary>Object storage. Local disk in development, a private bucket in production.</summary>
public interface IMediaStorage
{
    Task<string> SaveAsync(string storageKey, Stream content, string contentType, CancellationToken cancellationToken);

    Task DeleteAsync(string storageKey, CancellationToken cancellationToken);

    string GetPublicUrl(string storageKey, int width);
}
