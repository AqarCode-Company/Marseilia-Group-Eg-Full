namespace Marseilia.Infrastructure.Options;

public sealed class StorageOptions
{
    public const string SectionName = "Storage";

    /// <summary>Local or S3. Local writes under <see cref="LocalRoot"/> for development only.</summary>
    public string Provider { get; set; } = "Local";

    public string LocalRoot { get; set; } = "media-uploads";

    public string PublicBaseUrl { get; set; } = "https://cdn.marseilia.local";

    public string Bucket { get; set; } = string.Empty;

    public string AccessKey { get; set; } = string.Empty;

    public string SecretKey { get; set; } = string.Empty;
}
