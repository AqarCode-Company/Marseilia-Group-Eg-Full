using Marseilia.Domain.Auditing;
using Marseilia.Domain.Common;
using Marseilia.Domain.Content;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class SiteSettingConfiguration : IEntityTypeConfiguration<SiteSetting>
{
    public void Configure(EntityTypeBuilder<SiteSetting> builder)
    {
        builder.ToTable("SiteSettings", t =>
        {
            t.HasCheckConstraint("CK_SiteSettings_Type",
                "[ValueType] IN ('string','number','boolean','json','phone','url','color')");
            t.HasCheckConstraint("CK_SiteSettings_Verif",
                "[VerificationStatus] IN ('Confirmed','Probable','Unverified','NotPublished')");
        });

        builder.HasKey(s => new { s.SettingKey, s.Locale });
        builder.Property(s => s.SettingKey).HasColumnType("varchar(100)");
        builder.Property(s => s.Locale).HasColumnType("varchar(8)").IsRequired().HasDefaultValue("ar");
        builder.Property(s => s.GroupName).HasColumnType("varchar(40)").IsRequired();
        builder.Property(s => s.ValueText).HasMaxLength(2000);
        builder.Property(s => s.ValueType).HasColumnType("varchar(16)").IsRequired().HasDefaultValue("string");
        builder.Property(s => s.DescriptionAr).HasMaxLength(400);
        builder.Property(s => s.IsPublic).HasDefaultValue(true);
        builder.Property(s => s.VerificationStatus).HasConversion(
            v => v.ToCode(),
            v => VerificationStatusCodes.FromCode(v)).HasColumnType("varchar(16)");
    }
}

public sealed class ContentBlockConfiguration : IEntityTypeConfiguration<ContentBlock>
{
    public void Configure(EntityTypeBuilder<ContentBlock> builder)
    {
        builder.ToTable("ContentBlocks", t => t.HasCheckConstraint("CK_ContentBlocks_Verif",
            "[VerificationStatus] IN ('Confirmed','Probable','Unverified')"));

        builder.HasKey(b => b.Id);
        builder.Property(b => b.BlockKey).HasColumnType("varchar(100)").IsRequired();
        builder.Property(b => b.Locale).HasColumnType("varchar(8)").IsRequired().HasDefaultValue("ar");
        builder.Property(b => b.Title).HasMaxLength(200);
        builder.Property(b => b.VerificationStatus).HasConversion(
            v => v.ToCode(),
            v => VerificationStatusCodes.FromCode(v)).HasColumnType("varchar(16)");
        builder.HasIndex(b => new { b.BlockKey, b.Locale }).IsUnique()
            .HasDatabaseName("UQ_ContentBlocks_Key_Locale");
    }
}

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("AuditLog", t => t.HasCheckConstraint("CK_AuditLog_Action",
            "[Action] IN ('insert','update','soft_delete','restore','export','login','login_failed')"));

        builder.HasKey(a => a.Id);
        builder.Property(a => a.TableName).HasColumnType("varchar(64)").IsRequired();
        builder.Property(a => a.RowId).HasColumnType("varchar(64)").IsRequired();
        builder.Property(a => a.Action).HasColumnType("varchar(16)").IsRequired();
        builder.Property(a => a.IpHash).HasColumnType("char(64)");
        builder.HasIndex(a => new { a.TableName, a.RowId, a.ChangedAtUtc })
            .HasDatabaseName("IX_AuditLog_Row").IsDescending(false, false, true);
        builder.HasIndex(a => new { a.ChangedByUserId, a.ChangedAtUtc })
            .HasDatabaseName("IX_AuditLog_User").IsDescending(false, true);
    }
}

public sealed class OutboxMessageConfiguration : IEntityTypeConfiguration<OutboxMessage>
{
    public void Configure(EntityTypeBuilder<OutboxMessage> builder)
    {
        builder.ToTable("OutboxMessages");
        builder.HasKey(o => o.Id);
        builder.Property(o => o.Type).HasColumnType("varchar(60)").IsRequired();
        builder.Property(o => o.PayloadJson).IsRequired();
        builder.Property(o => o.LastError).HasMaxLength(1000);
        builder.HasIndex(o => o.CreatedAtUtc).HasDatabaseName("IX_Outbox_Pending")
            .HasFilter("[ProcessedAtUtc] IS NULL");
    }
}

public sealed class NumberSequenceConfiguration : IEntityTypeConfiguration<NumberSequence>
{
    public void Configure(EntityTypeBuilder<NumberSequence> builder)
    {
        builder.ToTable("NumberSequences");
        builder.HasKey(s => s.Name);
        builder.Property(s => s.Name).HasColumnType("varchar(40)");
    }
}
