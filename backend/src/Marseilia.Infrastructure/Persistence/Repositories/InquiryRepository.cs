using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Crm;
using Microsoft.EntityFrameworkCore;

namespace Marseilia.Infrastructure.Persistence.Repositories;

public sealed class InquiryRepository(MarseiliaDbContext db) : IInquiryRepository
{
    public async Task AddAsync(Inquiry inquiry, CancellationToken cancellationToken) =>
        await db.Inquiries.AddAsync(inquiry, cancellationToken);

    public Task<Inquiry?> GetForUpdateAsync(long id, CancellationToken cancellationToken) =>
        db.Inquiries.FirstOrDefaultAsync(i => i.Id == id, cancellationToken);

    public Task<int> CountRecentByPhoneAsync(string phoneE164, DateTimeOffset sinceUtc, CancellationToken cancellationToken) =>
        db.Inquiries.CountAsync(
            i => i.PhoneE164 == phoneE164 && i.CreatedAtUtc >= sinceUtc,
            cancellationToken);
}
