namespace Marseilia.Domain.Common;

/// <summary>Optimistic concurrency. A mismatch is a 409, never a silent overwrite.</summary>
public interface IHasRowVersion
{
    byte[] RowVersion { get; set; }
}
