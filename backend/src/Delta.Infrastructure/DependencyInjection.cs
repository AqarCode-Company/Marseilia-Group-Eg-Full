using Delta.Application.Common.Ports;
using Delta.Infrastructure.Jobs;
using Delta.Infrastructure.Options;
using Delta.Infrastructure.Persistence;
using Delta.Infrastructure.Persistence.Interceptors;
using Delta.Infrastructure.Persistence.ReadModels;
using Delta.Infrastructure.Persistence.Repositories;
using Delta.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Delta.Infrastructure;

public static class DependencyInjection
{
    /// <summary>DbContext, interceptors and the unit of work. One transaction per request.</summary>
    public static IServiceCollection AddDeltaDatabase(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DeltaDb")
            ?? throw new InvalidOperationException(
                "ConnectionStrings:DeltaDb is required. Locally use dotnet user-secrets; in production an environment variable.");

        services.AddScoped<AuditSaveChangesInterceptor>();

        services.AddDbContext<DeltaDbContext>((provider, options) =>
        {
            options.UseSqlServer(connectionString, sql =>
            {
                sql.MigrationsAssembly(typeof(DeltaDbContext).Assembly.FullName);
                sql.EnableRetryOnFailure(3);
                sql.CommandTimeout(30);
            });

            options.AddInterceptors(provider.GetRequiredService<AuditSaveChangesInterceptor>());
        });

        services.AddScoped<IUnitOfWork>(provider => provider.GetRequiredService<DeltaDbContext>());

        return services;
    }

    /// <summary>Ports and their implementations: storage, hashing, tokens, jobs, read models.</summary>
    public static IServiceCollection AddDeltaInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddMemoryCache();
        services.Configure<StorageOptions>(configuration.GetSection(StorageOptions.SectionName));

        services.AddSingleton<IClock, SystemClock>();
        services.AddSingleton<IArabicNormalizer, ArabicNormalizer>();
        services.AddSingleton<IWhatsAppChannel, ClickToChatWhatsAppChannel>();
        services.AddSingleton<IPasswordHasher, IdentityPasswordHasher>();
        services.AddScoped<ITokenService, JwtTokenService>();
        services.AddScoped<IIdempotencyStore, IdempotencyStore>();
        services.AddScoped<IMediaStorage, LocalMediaStorage>();
        services.AddScoped<IImageProcessor, SkiaImageProcessor>();
        services.AddScoped<IEmailSender, LoggingEmailSender>();
        services.AddScoped<IReferenceCodeGenerator, ReferenceCodeGenerator>();

        services.AddScoped<IPropertyRepository, PropertyRepository>();
        services.AddScoped<IContactRepository, ContactRepository>();
        services.AddScoped<ILeadRepository, LeadRepository>();
        services.AddScoped<IInquiryRepository, InquiryRepository>();
        services.AddScoped<ICrmWriteRepository, CrmWriteRepository>();
        services.AddScoped<ISiteSettingsRepository, SiteSettingsRepository>();
        services.AddScoped<IIdentityRepository, IdentityRepository>();
        services.AddScoped<IReferenceDataRepository, ReferenceDataRepository>();

        services.AddScoped<IPropertyReadModel, PropertyReadModel>();
        services.AddScoped<IReferenceDataReadModel, ReferenceDataReadModel>();
        services.AddScoped<IAdminReadModel, AdminReadModel>();

        services.AddScoped<EscalateUnassignedLeadsJob>();
        services.AddScoped<OutboxDispatcherJob>();
        services.AddScoped<DailyFollowUpDigestJob>();
        services.AddScoped<CleanupExpiredRefreshTokensJob>();
        services.AddScoped<PurgeInquirySpamJob>();

        return services;
    }
}
