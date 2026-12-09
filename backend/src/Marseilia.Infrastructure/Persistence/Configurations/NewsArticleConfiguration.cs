using Marseilia.Domain.Common;
using Marseilia.Domain.News;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class NewsArticleConfiguration : IEntityTypeConfiguration<NewsArticle>
{
    public void Configure(EntityTypeBuilder<NewsArticle> builder)
    {
        builder.ToTable("NewsArticles", t =>
        {
            t.HasCheckConstraint("CK_NewsArticles_Verif",
                "[VerificationStatus] IN ('Confirmed','Probable','Unverified')");
        });

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Slug).HasColumnType("varchar(180)").IsRequired();
        builder.Property(a => a.TitleAr).HasMaxLength(240).IsRequired();
        builder.Property(a => a.TitleEn).HasMaxLength(240);
        builder.Property(a => a.ExcerptAr).HasMaxLength(600);
        builder.Property(a => a.BodyAr);
        builder.Property(a => a.HeroImageUrl).HasMaxLength(600);
        builder.Property(a => a.SourceUrl).HasMaxLength(600);
        builder.Property(a => a.VerificationStatus).HasConversion(
            v => v.ToCode(),
            v => VerificationStatusCodes.FromCode(v)).HasMaxLength(16);
        builder.Property(a => a.RowVersion).IsRowVersion();
        builder.Property(a => a.IsPublished).HasDefaultValue(false);
        builder.Property(a => a.SortOrder).HasDefaultValue((short)0);

        builder.HasIndex(a => a.Slug).IsUnique().HasDatabaseName("UQ_NewsArticles_Slug");
        builder.HasIndex(a => a.PublishedAtUtc).HasDatabaseName("IX_NewsArticles_PublishedAt");
    }
}
