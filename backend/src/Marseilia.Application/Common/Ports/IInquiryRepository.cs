using Marseilia.Domain.Crm;

namespace Marseilia.Application.Common.Ports;

public interface IInquiryRepository
{
    Task AddAsync(Inquiry inquiry, CancellationToken cancellationToken);

    Task<Inquiry?> GetForUpdateAsync(long id, CancellationToken cancellationToken);

    Task<int> CountRecentByPhoneAsync(string phoneE164, DateTimeOffset sinceUtc, CancellationToken cancellationToken);
}
