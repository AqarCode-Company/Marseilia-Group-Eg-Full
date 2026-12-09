using Marseilia.Domain.Common;

namespace Marseilia.Domain.Crm;

/// <summary>
/// A closed deal. Creating one closes three things at once: the deal, the lead (won)
/// and the property (sold or rented), so it runs in one transaction.
/// </summary>
public sealed class Deal : Entity<long>, IAuditableEntity, IHasRowVersion
{
    public long LeadId { get; set; }

    public long? PropertyId { get; set; }

    public DealType DealType { get; set; }

    public decimal AgreedPrice { get; set; }

    public string Currency { get; set; } = "EGP";

    public decimal? CommissionAmount { get; set; }

    public decimal? CommissionPercent { get; set; }

    public DateTimeOffset ClosedAtUtc { get; set; }

    public string? Notes { get; set; }

    public byte[] RowVersion { get; set; } = [];

    public DateTimeOffset CreatedAtUtc { get; set; }

    public int? CreatedByUserId { get; set; }

    public DateTimeOffset UpdatedAtUtc { get; set; }

    public int? UpdatedByUserId { get; set; }

    public static Result<Deal> Create(
        long leadId,
        long? propertyId,
        DealType dealType,
        decimal agreedPrice,
        decimal? commissionAmount,
        DateTimeOffset closedAtUtc,
        DateTimeOffset atUtc,
        int? byUserId,
        string? notes = null)
    {
        if (agreedPrice <= 0)
        {
            return Result<Deal>.Failure(Error.Validation("agreedPrice", "السعر المتفق عليه لازم يكون أكبر من صفر"));
        }

        return Result<Deal>.Success(new Deal
        {
            LeadId = leadId,
            PropertyId = propertyId,
            DealType = dealType,
            AgreedPrice = agreedPrice,
            CommissionAmount = commissionAmount,
            ClosedAtUtc = closedAtUtc,
            Notes = notes,
            CreatedAtUtc = atUtc,
            UpdatedAtUtc = atUtc,
            CreatedByUserId = byUserId,
            UpdatedByUserId = byUserId,
        });
    }
}
