using System.Reflection;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Common;
using Marseilia.Domain.Crm;
using Marseilia.Domain.Properties;
using Marseilia.Domain.Reference;

namespace Marseilia.Application.Tests;

/// <summary>
/// Hand-written fakes, not a mocking library: a fake that records what happened reads
/// better in a failure message than a verified expectation.
/// </summary>
public sealed class FakeClock : IClock
{
    public DateTimeOffset UtcNow { get; set; } = new(2026, 12, 9, 9, 30, 0, TimeSpan.Zero);

    public TimeZoneInfo BusinessTimeZone => TimeZoneInfo.Utc;
}

public sealed class FakeCurrentUser : ICurrentUser
{
    public int? UserId { get; set; }

    public int? AgentId { get; set; }

    public string? Email => null;

    public IReadOnlySet<string> Permissions { get; set; } = new HashSet<string>();

    public string? IpHash => "ip-hash";

    public string? CorrelationId => "trace";

    public bool IsAuthenticated => UserId is not null;

    public bool Can(string permission) => Permissions.Contains(permission);
}

public sealed class FakeUnitOfWork : IUnitOfWork
{
    public int SaveCount { get; private set; }

    /// <summary>Set to make the next save fail, the way a database constraint does in production.</summary>
    public Exception? FailWith { get; set; }

    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        SaveCount++;
        return FailWith is null ? Task.FromResult(0) : Task.FromException<int>(FailWith);
    }

    public Task<IUnitOfWorkTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default) =>
        throw new NotSupportedException();

    public sealed class NoTransaction : IUnitOfWorkTransaction
    {
        public Task CommitAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;

        public Task RollbackAsync(CancellationToken cancellationToken = default) => Task.CompletedTask;

        public ValueTask DisposeAsync() => ValueTask.CompletedTask;
    }
}

public sealed class FakeInquiryRepository : IInquiryRepository
{
    public List<Inquiry> Added { get; } = [];

    public Task AddAsync(Inquiry inquiry, CancellationToken cancellationToken)
    {
        Added.Add(inquiry);
        return Task.CompletedTask;
    }

    public Task<Inquiry?> GetForUpdateAsync(long id, CancellationToken cancellationToken) =>
        Task.FromResult(Added.FirstOrDefault(i => i.Id == id));

    public Task<int> CountRecentByPhoneAsync(string phoneE164, DateTimeOffset sinceUtc, CancellationToken cancellationToken) =>
        Task.FromResult(Added.Count(i => i.PhoneE164 == phoneE164));
}

public sealed class FakeContactRepository : IContactRepository
{
    public List<Contact> Added { get; } = [];

    public Contact? Existing { get; set; }

    public Task<Contact?> FindByPhoneAsync(string phoneE164, CancellationToken cancellationToken) =>
        Task.FromResult(Existing ?? Added.FirstOrDefault(c => c.PhoneE164 == phoneE164));

    public Task<Contact?> GetByIdAsync(long id, CancellationToken cancellationToken) =>
        Task.FromResult(Added.FirstOrDefault(c => c.Id == id));

    public Task AddAsync(Contact contact, CancellationToken cancellationToken)
    {
        EntityIds.Assign(contact, (long)(Added.Count + 1));
        Added.Add(contact);
        return Task.CompletedTask;
    }
}

public sealed class FakeLeadRepository : ILeadRepository
{
    public List<Lead> Added { get; } = [];

    public Task<Lead?> GetForUpdateAsync(long id, CancellationToken cancellationToken) =>
        Task.FromResult(Added.FirstOrDefault(l => l.Id == id));

    public Task AddAsync(Lead lead, CancellationToken cancellationToken)
    {
        EntityIds.Assign(lead, (long)(Added.Count + 1));
        Added.Add(lead);
        return Task.CompletedTask;
    }

    public Task AddActivityAsync(Activity activity, CancellationToken cancellationToken) => Task.CompletedTask;
}

public sealed class FakePropertyRepository : IPropertyRepository
{
    public List<Property> Properties { get; } = [];

    public Task<Property?> GetForUpdateAsync(long id, CancellationToken cancellationToken) =>
        Task.FromResult(Properties.FirstOrDefault(p => p.Id == id));

    public Task<Property?> GetBySlugOrReferenceAsync(string slugOrReference, CancellationToken cancellationToken) =>
        Task.FromResult(Properties.FirstOrDefault(p =>
            p.Slug == slugOrReference ||
            string.Equals(p.ReferenceCode, slugOrReference, StringComparison.OrdinalIgnoreCase)));

    public Task<bool> SlugExistsAsync(string slug, CancellationToken cancellationToken) =>
        Task.FromResult(Properties.Any(p => p.Slug == slug));

    public Task AddAsync(Property property, CancellationToken cancellationToken)
    {
        EntityIds.Assign(property, (long)(Properties.Count + 1));
        Properties.Add(property);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<PropertyStatusHistory>> GetPriceHistoryAsync(
        long propertyId,
        int take,
        CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<PropertyStatusHistory>>([]);

    /// <summary>Set by a test that needs the archive guard to see open work on a unit.</summary>
    public bool HasOpenWork { get; set; }

    public Task<bool> HasOpenLeadsOrDealAsync(long propertyId, CancellationToken cancellationToken) =>
        Task.FromResult(HasOpenWork);
}

public sealed class FakeReferenceCodeGenerator : IReferenceCodeGenerator
{
    private int _property = 1000;

    private int _inquiry;

    public Task<string> NextPropertyReferenceAsync(CancellationToken cancellationToken) =>
        Task.FromResult($"DL-{++_property}");

    public Task<string> NextInquiryReferenceAsync(CancellationToken cancellationToken) =>
        Task.FromResult($"INQ-2026-{++_inquiry:D6}");
}

public sealed class FakeIdempotencyStore : IIdempotencyStore
{
    private readonly Dictionary<string, object> _values = [];

    public Task<T?> GetAsync<T>(string key, CancellationToken cancellationToken) =>
        Task.FromResult(_values.TryGetValue(key, out var value) && value is T typed ? typed : default);

    public Task SetAsync<T>(string key, T value, TimeSpan timeToLive, CancellationToken cancellationToken)
    {
        _values[key] = value!;
        return Task.CompletedTask;
    }
}

public sealed class FakeReferenceDataRepository : IReferenceDataRepository
{
    public Task<byte?> GetPropertyTypeIdAsync(string code, CancellationToken cancellationToken) =>
        Task.FromResult<byte?>(1);

    public Task<IReadOnlyList<byte>> GetAmenityIdsAsync(
        IReadOnlyCollection<string> codes,
        CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<byte>>([1]);

    public Task<short?> GetLeadSourceIdAsync(string code, CancellationToken cancellationToken) =>
        Task.FromResult<short?>(1);
}

public sealed class FakeArabicNormalizer : IArabicNormalizer
{
    public string Normalize(string? text) => (text ?? string.Empty).Trim();
}

public static class EntityIds
{
    /// <summary>Ids are database-generated; a fake repository assigns them the same way.</summary>
    public static void Assign<T>(T entity, long id)
        where T : class
    {
        var property = entity.GetType().GetProperty("Id", BindingFlags.Public | BindingFlags.Instance);
        if (property?.CanWrite == true)
        {
            property.SetValue(entity, Convert.ChangeType(id, property.PropertyType));
        }
    }
}

public sealed class FakeContentBlockRepository : IContentBlockRepository
{
    public List<Marseilia.Domain.Content.ContentBlock> Rows { get; } = [];

    public Task<IReadOnlyList<Marseilia.Domain.Content.ContentBlock>> ListAsync(string? key, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<Marseilia.Domain.Content.ContentBlock>>(
            Rows.Where(b => key is null || b.BlockKey == key).ToList());

    public Task<Marseilia.Domain.Content.ContentBlock?> GetAsync(int id, CancellationToken cancellationToken) =>
        Task.FromResult(Rows.FirstOrDefault(b => b.Id == id));

    public Task<Marseilia.Domain.Content.ContentBlock?> FindAsync(string key, string locale, CancellationToken cancellationToken) =>
        Task.FromResult(Rows.FirstOrDefault(b => b.BlockKey == key && b.Locale == locale));

    public Task<bool> HasOtherLocalesAsync(string key, string locale, CancellationToken cancellationToken) =>
        Task.FromResult(Rows.Any(b => b.BlockKey == key && b.Locale != locale));

    public Task AddAsync(Marseilia.Domain.Content.ContentBlock block, CancellationToken cancellationToken)
    {
        EntityIds.Assign(block, (long)(Rows.Count + 1));
        Rows.Add(block);
        return Task.CompletedTask;
    }

    public void Remove(Marseilia.Domain.Content.ContentBlock block) => Rows.Remove(block);
}
