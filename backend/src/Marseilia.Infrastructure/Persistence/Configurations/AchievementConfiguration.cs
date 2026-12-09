using Marseilia.Domain.Achievements;
using Marseilia.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class AchievementConfiguration : IEntityTypeConfiguration<Achievement>
{
    public void Configure(EntityTypeBuilder<Achievement> builder)
    {
        builder.ToTable("Achievements", t =>
        {
            t.HasCheckConstraint("CK_Achievements_Kind", "[Kind] IN (0,1,2,3)");
            t.HasCheckConstraint("CK_Achievements_Verif",
                "[VerificationStatus] IN ('Confirmed','Probable','Unverified')");
            t.HasCheckConstraint("CK_Achievements_ImageRights",
                "[ImageUrl] IS NULL OR [ImageRightsNote] IS NOT NULL");
        });

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Slug).HasColumnType("varchar(180)").IsRequired();
        builder.Property(a => a.NameAr).HasMaxLength(200).IsRequired();
        builder.Property(a => a.NameEn).HasMaxLength(200);
        builder.Property(a => a.LocationLineAr).HasMaxLength(300);
        builder.Property(a => a.DescriptionAr).HasMaxLength(600);
        builder.Property(a => a.SourceUrl).HasMaxLength(600);
        builder.Property(a => a.ImageUrl).HasMaxLength(600);
        builder.Property(a => a.ImageRightsNote).HasMaxLength(600);
        builder.Property(a => a.VerificationStatus).HasConversion(
            v => v.ToCode(),
            v => VerificationStatusCodes.FromCode(v)).HasMaxLength(16);
        builder.Property(a => a.RowVersion).IsRowVersion();
        builder.Property(a => a.IsPublished).HasDefaultValue(false);
        builder.Property(a => a.SortOrder).HasDefaultValue((short)0);

        builder.HasIndex(a => a.Slug).IsUnique().HasDatabaseName("UQ_Achievements_Slug");
        builder.HasIndex(a => a.SortOrder).HasDatabaseName("IX_Achievements_SortOrder");
        builder.HasIndex(a => a.ProjectId)
            .HasDatabaseName("IX_Achievements_Project")
            .HasFilter("[ProjectId] IS NOT NULL AND [IsDeleted] = 0");

        builder.HasOne<Domain.Reference.Project>().WithMany().HasForeignKey(a => a.ProjectId)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("FK_Achievements_Projects");
    }
}
