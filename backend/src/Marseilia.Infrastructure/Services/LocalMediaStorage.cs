using Marseilia.Application.Common.Ports;
using Marseilia.Infrastructure.Options;
using Microsoft.Extensions.Options;

namespace Marseilia.Infrastructure.Services;

/// <summary>
/// Development storage on disk. Production uses the same port with an object store;
/// the key layout and the public URL shape stay identical.
/// </summary>
public sealed class LocalMediaStorage(IOptions<StorageOptions> options) : IMediaStorage
{
    private readonly StorageOptions _options = options.Value;

    public async Task<string> SaveAsync(string storageKey, Stream content, string contentType, CancellationToken cancellationToken)
    {
        var root = Path.GetFullPath(_options.LocalRoot);
        var path = Path.GetFullPath(Path.Combine(root, storageKey.Replace('/', Path.DirectorySeparatorChar)));

        if (!path.StartsWith(root, StringComparison.Ordinal))
        {
            throw new InvalidOperationException("A storage key cannot escape the media root.");
        }

        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        await using var file = File.Create(path);
        await content.CopyToAsync(file, cancellationToken);
        return storageKey;
    }

    public Task DeleteAsync(string storageKey, CancellationToken cancellationToken)
    {
        var path = Path.Combine(_options.LocalRoot, storageKey.Replace('/', Path.DirectorySeparatorChar));
        if (File.Exists(path))
        {
            File.Delete(path);
        }

        return Task.CompletedTask;
    }

    public string GetPublicUrl(string storageKey, int width)
    {
        var name = Path.GetFileNameWithoutExtension(storageKey);
        var directory = Path.GetDirectoryName(storageKey)?.Replace('\\', '/') ?? string.Empty;
        var sized = string.IsNullOrEmpty(directory) ? $"{name}-{width}.webp" : $"{directory}/{name}-{width}.webp";
        return $"{_options.PublicBaseUrl.TrimEnd('/')}/{sized}";
    }
}
