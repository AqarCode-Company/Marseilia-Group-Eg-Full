namespace Marseilia.Application.Common.Ports;

/// <summary>
/// Gap-free public codes from the NumberSequences table inside a transaction, so a
/// customer holding a printed flyer never sees a number that points at nothing.
/// </summary>
public interface IReferenceCodeGenerator
{
    Task<string> NextPropertyReferenceAsync(CancellationToken cancellationToken);

    Task<string> NextInquiryReferenceAsync(CancellationToken cancellationToken);
}
