using Marseilia.Application.Common.Ports;
using Marseilia.Infrastructure.Jobs;
using Marseilia.Infrastructure.Options;
using Marseilia.Infrastructure.Persistence;
using Marseilia.Infrastructure.Persistence.Interceptors;
using Marseilia.Infrastructure.Persistence.ReadModels;
using Marseilia.Infrastructure.Persistence.Repositories;
using Marseilia.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Marseilia.Infrastructure;

public static class DependencyInjection
{
    /// <summary>DbContext, interceptors and the unit of work. One transaction per request.</summary>
    public static IServiceCollection AddMarseiliaDatabase(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("MarseiliaDb")
            ?? throw new InvalidOperationException(
                "ConnectionStrings:MarseiliaDb is required. Locally use dotnet user-secrets; in production an environment variable.");

        services.AddScoped<IProjectRepository, ProjectRepository>();
        services.AddScoped<AuditSaveChangesInterceptor>();

        services.AddDbContext<MarseiliaDbContext>((provider, options) =>
        {
            options.UseSqlServer(connectionString, sql =>
            {
                sql.MigrationsAssembly(typeof(MarseiliaDbContext).Assembly.FullName);
                sql.EnableRetryOnFailure(3);
                sql.CommandTimeout(30);
            });

            options.AddInterceptors(provider.GetRequiredService<AuditSaveChangesInterceptor>());
        });

        services.AddScoped<IUnitOfWork>(provider => provider.GetRequiredService<MarseiliaDbContext>());

        return services;
    }

    /// <summary>Ports and their implementations: storage, hashing, tokens, jobs, read models.</summary>
    public static IServiceCollection AddMarseiliaInfrastructure(this IServiceCollection services, IConfiguration configuration)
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
        services.AddScoped<ISiteContentRepository, SiteContentRepository>();
        services.AddScoped<IContentBlockRepository, ContentBlockRepository>();
        services.AddScoped<IIdentityRepository, IdentityRepository>();
        services.AddScoped<IReferenceDataRepository, ReferenceDataRepository>();
        services.AddScoped<IBranchRepository, BranchRepository>();

        services.AddScoped<IPropertyReadModel, PropertyReadModel>();
        services.AddScoped<IReferenceDataReadModel, ReferenceDataReadModel>();
        services.AddScoped<IAdminReadModel, AdminReadModel>();
        services.AddScoped<INewsRepository, NewsRepository>();
        services.AddScoped<IAchievementRepository, AchievementRepository>();

        services.AddScoped<EscalateUnassignedLeadsJob>();
        services.AddScoped<OutboxDispatcherJob>();
        services.AddScoped<DailyFollowUpDigestJob>();
        services.AddScoped<CleanupExpiredRefreshTokensJob>();
        services.AddScoped<PurgeInquirySpamJob>();

        return services;
    }
}
