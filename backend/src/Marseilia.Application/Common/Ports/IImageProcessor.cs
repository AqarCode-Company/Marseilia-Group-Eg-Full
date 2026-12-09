namespace Marseilia.Application.Common.Ports;

public sealed record ProcessedImage(
    byte[] Width400,
    byte[] Width800,
    byte[] Width1600,
    int Width,
    int Height,
    string ContentType,
    string BlurPlaceholderBase64);

/// <summary>
/// Decodes, validates and re-encodes an upload. Sniffs the real bytes, rejects a
/// short edge under 800 px, and strips EXIF including GPS: a phone photo can carry
/// the seller's home coordinates.
/// </summary>
public interface IImageProcessor
{
    Task<ProcessedImage> ProcessAsync(Stream source, CancellationToken cancellationToken);
}

/// <summary>
/// The upload is not a usable photo. It lives here, next to the port that raises it, so the
/// application layer can map it to a 422 without referencing an image library.
/// </summary>
public sealed class UnsupportedMediaException(string message) : Exception(message);
