using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Achievements;
using Marseilia.Domain.Auditing;
using Marseilia.Domain.Branches;
using Marseilia.Domain.Content;
using Marseilia.Domain.Crm;
using Marseilia.Domain.Identity;
using Marseilia.Domain.News;
using Marseilia.Domain.Properties;
using Marseilia.Domain.Reference;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Marseilia.Infrastructure.Persistence;

/// <summary>
/// The one DbContext. Entity configurations live in this assembly next to it, so the
/// migration, sql/schema.sql and the entity configuration cannot drift apart quietly.
/// </summary>
public sealed class MarseiliaDbContext(DbContextOptions<MarseiliaDbContext> options)
    : DbContext(options), IUnitOfWork
{
    public DbSet<User> Users => Set<User>();

    public DbSet<Role> Roles => Set<Role>();

    public DbSet<Permission> Permissions => Set<Permission>();

    public DbSet<UserRole> UserRoles => Set<UserRole>();

    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    public DbSet<Agent> Agents => Set<Agent>();

    public DbSet<Branch> Branches => Set<Branch>();

    public DbSet<Location> Locations => Set<Location>();

    public DbSet<PropertyType> PropertyTypes => Set<PropertyType>();

    public DbSet<Amenity> Amenities => Set<Amenity>();

    public DbSet<Developer> Developers => Set<Developer>();

    public DbSet<Project> Projects => Set<Project>();

    public DbSet<NewsArticle> NewsArticles => Set<NewsArticle>();

    public DbSet<Achievement> Achievements => Set<Achievement>();

    public DbSet<LeadSource> LeadSources => Set<LeadSource>();

    public DbSet<Property> Properties => Set<Property>();

    public DbSet<PropertyAmenity> PropertyAmenities => Set<PropertyAmenity>();

    public DbSet<PropertyMedia> PropertyMedia => Set<PropertyMedia>();

    public DbSet<PropertyStatusHistory> PropertyStatusHistory => Set<PropertyStatusHistory>();

    public DbSet<Contact> Contacts => Set<Contact>();

    public DbSet<Inquiry> Inquiries => Set<Inquiry>();

    public DbSet<Lead> Leads => Set<Lead>();

    public DbSet<Activity> Activities => Set<Activity>();

    public DbSet<CrmTask> Tasks => Set<CrmTask>();

    public DbSet<Viewing> Viewings => Set<Viewing>();

    public DbSet<Deal> Deals => Set<Deal>();

    public DbSet<SiteSetting> SiteSettings => Set<SiteSetting>();

    public DbSet<ContentBlock> ContentBlocks => Set<ContentBlock>();

    public DbSet<AuditLog> AuditLog => Set<AuditLog>();

    public DbSet<OutboxMessage> OutboxMessages => Set<OutboxMessage>();

    public DbSet<NumberSequence> NumberSequences => Set<NumberSequence>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(MarseiliaDbContext).Assembly);

        modelBuilder.Entity<Property>().HasQueryFilter(p => !p.IsDeleted);
        modelBuilder.Entity<Lead>().HasQueryFilter(l => !l.IsDeleted);
        modelBuilder.Entity<Contact>().HasQueryFilter(c => !c.IsDeleted);
        modelBuilder.Entity<Project>().HasQueryFilter(p => !p.IsDeleted);

        // sql/schema.sql gives CreatedAtUtc and UpdatedAtUtc a default of SYSUTCDATETIME(), and the
        // model has to say the same thing. Without it a database built from the migrations rejects
        // any insert that leaves the column out, which is how the content seed failed on a fresh
        // database. The SaveChanges interceptor still stamps both columns on every audited entity;
        // this default is what covers raw SQL and any future table that forgets to set them.
        foreach (var property in modelBuilder.Model.GetEntityTypes().SelectMany(t => t.GetProperties()))
        {
            if (property.Name is "CreatedAtUtc" or "UpdatedAtUtc")
            {
                property.SetDefaultValueSql("SYSUTCDATETIME()");
            }
        }
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<decimal>().HavePrecision(14, 2);
        configurationBuilder.Properties<DateTimeOffset>().HaveConversion<UtcDateTimeOffsetConverter>();
        configurationBuilder.Properties<DateTimeOffset>().HaveColumnType("datetime2(3)");
    }

    /// <summary>
    /// A rowversion mismatch becomes a typed exception so the API can answer 409
    /// instead of letting the last writer win silently.
    /// </summary>
    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            return await base.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            throw new ConcurrencyConflictException(
                "تم تعديل السجل من مستخدم تاني، حدّث الصفحة وجرّب تاني", ex);
        }
    }

    public async Task<IUnitOfWorkTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        var transaction = await Database.BeginTransactionAsync(cancellationToken);
        return new EfUnitOfWorkTransaction(transaction);
    }

    private sealed class EfUnitOfWorkTransaction(IDbContextTransaction transaction)
        : IUnitOfWorkTransaction
    {
        public Task CommitAsync(CancellationToken cancellationToken = default) =>
            transaction.CommitAsync(cancellationToken);

        public Task RollbackAsync(CancellationToken cancellationToken = default) =>
            transaction.RollbackAsync(cancellationToken);

        public ValueTask DisposeAsync() => transaction.DisposeAsync();
    }
}
