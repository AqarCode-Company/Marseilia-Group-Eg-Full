using Marseilia.Application.Common.Ports;
using SkiaSharp;

namespace Marseilia.Infrastructure.Services;

/// <summary>
/// Decodes the actual bytes rather than trusting the extension or the content-type
/// header, rejects anything under 800 px on the short edge, and re-encodes every
/// derivative from pixels: that is what strips EXIF, including the GPS tag a phone
/// photo carries from the seller's home.
/// </summary>
public sealed class SkiaImageProcessor : IImageProcessor
{
    private static readonly int[] Widths = [400, 800, 1600];
    private const int MinimumShortEdge = 800;
    private const int WebpQuality = 78;
    private const int PlaceholderWidth = 24;

    public Task<ProcessedImage> ProcessAsync(Stream source, CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        source.CopyTo(buffer);
        buffer.Position = 0;

        using var bitmap = SKBitmap.Decode(buffer)
            ?? throw new UnsupportedMediaException("الملف مش صورة مقروءة");

        var shortEdge = Math.Min(bitmap.Width, bitmap.Height);
        if (shortEdge < MinimumShortEdge)
        {
            throw new UnsupportedMediaException($"الصورة صغيرة، أقل من {MinimumShortEdge} بكسل في الضلع الأقصر");
        }

        var derivatives = new Dictionary<int, byte[]>();
        foreach (var width in Widths)
        {
            cancellationToken.ThrowIfCancellationRequested();
            derivatives[width] = Encode(bitmap, width, SKEncodedImageFormat.Webp, WebpQuality);
        }

        var placeholder = Convert.ToBase64String(
            Encode(bitmap, PlaceholderWidth, SKEncodedImageFormat.Png, 60));

        return Task.FromResult(new ProcessedImage(
            derivatives[400],
            derivatives[800],
            derivatives[1600],
            bitmap.Width,
            bitmap.Height,
            "image/webp",
            placeholder));
    }

    private static byte[] Encode(SKBitmap source, int targetWidth, SKEncodedImageFormat format, int quality)
    {
        var width = Math.Min(targetWidth, source.Width);
        var height = Math.Max(1, (int)Math.Round(source.Height * (width / (double)source.Width)));

        using var resized = source.Resize(
            new SKImageInfo(width, height, SKColorType.Rgba8888, SKAlphaType.Premul),
            new SKSamplingOptions(SKCubicResampler.Mitchell))
            ?? throw new UnsupportedMediaException("تعذّر تغيير مقاس الصورة");

        using var image = SKImage.FromBitmap(resized);
        using var data = image.Encode(format, quality)
            ?? throw new UnsupportedMediaException("تعذّر تحويل الصورة");

        return data.ToArray();
    }
}
