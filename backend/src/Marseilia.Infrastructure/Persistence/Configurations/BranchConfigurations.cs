using Marseilia.Domain.Branches;
using Marseilia.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class BranchConfiguration : IEntityTypeConfiguration<Branch>
{
    public void Configure(EntityTypeBuilder<Branch> builder)
    {
        builder.ToTable("Branches", t =>
        {
            t.HasCheckConstraint("CK_Branches_Kind", "[Kind] IN ('corporate','own_office')");
            t.HasCheckConstraint("CK_Branches_Verif",
                "[VerificationStatus] IN ('Confirmed','Probable','Unverified','NotPublished')");
            t.HasCheckConstraint("CK_Branches_LatLng",
                "([Latitude] IS NULL AND [Longitude] IS NULL) OR ([Latitude] IS NOT NULL AND [Longitude] IS NOT NULL)");
        });

        builder.HasKey(b => b.Id);
        builder.Property(b => b.Slug).HasColumnType("varchar(60)").IsRequired();
        builder.HasIndex(b => b.Slug).IsUnique().HasDatabaseName("UQ_Branches_Slug");
        builder.Property(b => b.Kind).HasColumnType("varchar(16)").IsRequired().HasDefaultValue(BranchKinds.Corporate);
        builder.Property(b => b.NameAr).HasMaxLength(120).IsRequired();
        builder.Property(b => b.NameEn).HasMaxLength(120);
        builder.Property(b => b.AddressAr).HasMaxLength(400);
        builder.Property(b => b.AddressEn).HasMaxLength(400);

        // Numbers are text on purpose: a landline beginning with a zero is not a number to do
        // arithmetic with, and storing it as one is how the zero disappears.
        builder.Property(b => b.Phone).HasColumnType("varchar(30)");
        builder.Property(b => b.PhoneAlt).HasColumnType("varchar(30)");
        builder.Property(b => b.PhoneAlt2).HasColumnType("varchar(30)");
        builder.Property(b => b.Fax).HasColumnType("varchar(30)");
        builder.Property(b => b.Mobile).HasColumnType("varchar(30)");
        builder.Property(b => b.Latitude).HasColumnType("decimal(9,6)");
        builder.Property(b => b.Longitude).HasColumnType("decimal(9,6)");
        builder.Property(b => b.SourceUrl).HasColumnType("varchar(400)");
        builder.Property(b => b.VerificationStatus).HasConversion(
            v => v.ToCode(),
            v => VerificationStatusCodes.FromCode(v)).HasColumnType("varchar(16)");
        builder.Property(b => b.IsPublished).HasDefaultValue(true);
    }
}
