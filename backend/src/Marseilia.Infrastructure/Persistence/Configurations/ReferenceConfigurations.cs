using Marseilia.Domain.Common;
using Marseilia.Domain.Reference;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class LocationConfiguration : IEntityTypeConfiguration<Location>
{
    public void Configure(EntityTypeBuilder<Location> builder)
    {
        builder.ToTable("Locations", t =>
        {
            t.HasCheckConstraint("CK_Locations_Kind", "[Kind] IN ('city','district','street')");
            t.HasCheckConstraint("CK_Locations_Verif", "[VerificationStatus] IN ('Confirmed','Observed','Unverified')");
        });

        builder.HasKey(l => l.Id);
        builder.Property(l => l.Kind).HasConversion(
            v => v == LocationKind.City ? "city" : v == LocationKind.District ? "district" : "street",
            v => v == "city" ? LocationKind.City : v == "district" ? LocationKind.District : LocationKind.Street)
            .HasColumnType("varchar(16)");
        builder.Property(l => l.NameAr).HasMaxLength(120).IsRequired();
        builder.Property(l => l.NameEn).HasMaxLength(120);
        builder.Property(l => l.Latitude).HasColumnType("decimal(9,6)");
        builder.Property(l => l.Longitude).HasColumnType("decimal(9,6)");
        builder.Property(l => l.VerificationStatus).HasConversion(
            v => v.ToCode(),
            v => VerificationStatusCodes.FromCode(v)).HasMaxLength(16);
        builder.Property(l => l.IsActive).HasDefaultValue(true);
        builder.Property(l => l.SortOrder).HasDefaultValue((short)0);

        builder.HasOne(l => l.Parent).WithMany(l => l.Children).HasForeignKey(l => l.ParentId)
            .HasConstraintName("FK_Locations_Parent");
        builder.HasIndex(l => new { l.ParentId, l.NameAr })
            .IsUnique()
            .HasFilter("[IsActive] = 1")
            .HasDatabaseName("UX_Locations_Parent_Name");
    }
}

public sealed class PropertyTypeConfiguration : IEntityTypeConfiguration<PropertyType>
{
    public void Configure(EntityTypeBuilder<PropertyType> builder)
    {
        builder.ToTable("PropertyTypes");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).ValueGeneratedOnAdd();
        builder.Property(t => t.Code).HasColumnType("varchar(24)").IsRequired();
        builder.Property(t => t.LabelAr).HasMaxLength(60).IsRequired();
        builder.Property(t => t.LabelEn).HasMaxLength(60);
        builder.Property(t => t.IsActive).HasDefaultValue(true);
        builder.HasIndex(t => t.Code).IsUnique().HasDatabaseName("UQ_PropertyTypes_Code");
    }
}

public sealed class AmenityConfiguration : IEntityTypeConfiguration<Amenity>
{
    public void Configure(EntityTypeBuilder<Amenity> builder)
    {
        builder.ToTable("Amenities");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedOnAdd();
        builder.Property(a => a.Code).HasColumnType("varchar(32)").IsRequired();
        builder.Property(a => a.LabelAr).HasMaxLength(80).IsRequired();
        builder.Property(a => a.IsActive).HasDefaultValue(true);
        builder.HasIndex(a => a.Code).IsUnique().HasDatabaseName("UQ_Amenities_Code");
    }
}

public sealed class DeveloperConfiguration : IEntityTypeConfiguration<Developer>
{
    public void Configure(EntityTypeBuilder<Developer> builder)
    {
        builder.ToTable("Developers");
        builder.HasKey(d => d.Id);
        builder.Property(d => d.NameAr).HasMaxLength(160).IsRequired();
        builder.Property(d => d.NameEn).HasMaxLength(160);
        builder.Property(d => d.Website).HasMaxLength(300);
        builder.Property(d => d.PhoneE164).HasColumnType("varchar(20)");
        builder.Property(d => d.Notes).HasMaxLength(1000);
        builder.Property(d => d.IsActive).HasDefaultValue(true);
    }
}

public sealed class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> builder)
    {
        builder.ToTable("Projects", t =>
        {
            t.HasCheckConstraint("CK_Projects_Status",
                "[StatusCode] IN ('unverified','planned','under_construction','ready')");
            t.HasCheckConstraint("CK_Projects_Verif",
                "[VerificationStatus] IN ('Confirmed','Probable','Unverified')");
        });

        builder.HasKey(p => p.Id);
        builder.Property(p => p.NameAr).HasMaxLength(160).IsRequired();
        builder.Property(p => p.NameEn).HasMaxLength(160);
        builder.Property(p => p.Slug).HasColumnType("varchar(160)").IsRequired();
        builder.Property(p => p.DescriptionAr);
        builder.Property(p => p.DescriptionEn);
        builder.Property(p => p.Status).HasColumnName("StatusCode").HasConversion(
            v => v == ProjectStatus.Planned ? "planned"
                : v == ProjectStatus.UnderConstruction ? "under_construction"
                : v == ProjectStatus.Ready ? "ready"
                : "unverified",
            v => v == "planned" ? ProjectStatus.Planned
                : v == "under_construction" ? ProjectStatus.UnderConstruction
                : v == "ready" ? ProjectStatus.Ready
                : ProjectStatus.Unverified).HasColumnType("varchar(24)");
        builder.Property(p => p.VerificationStatus).HasConversion(
            v => v.ToCode(),
            v => VerificationStatusCodes.FromCode(v)).HasMaxLength(16);
        builder.Property(p => p.RowVersion).IsRowVersion();
        builder.Property(p => p.IsPublished).HasDefaultValue(false);

        builder.HasIndex(p => p.Slug).IsUnique().HasDatabaseName("UQ_Projects_Slug");
        builder.HasOne<Developer>().WithMany().HasForeignKey(p => p.DeveloperId)
            .HasConstraintName("FK_Projects_Developers");
        builder.HasOne<Location>().WithMany().HasForeignKey(p => p.LocationId)
            .HasConstraintName("FK_Projects_Locations");
    }
}

public sealed class LeadSourceConfiguration : IEntityTypeConfiguration<LeadSource>
{
    public void Configure(EntityTypeBuilder<LeadSource> builder)
    {
        builder.ToTable("LeadSources");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).ValueGeneratedOnAdd();
        builder.Property(s => s.Code).HasColumnType("varchar(32)").IsRequired();
        builder.Property(s => s.LabelAr).HasMaxLength(80).IsRequired();
        builder.Property(s => s.LabelEn).HasMaxLength(80);
        builder.Property(s => s.Campaign).HasMaxLength(80);
        builder.Property(s => s.IsActive).HasDefaultValue(true);
        builder.HasIndex(s => s.Code).IsUnique().HasDatabaseName("UQ_LeadSources_Code");
    }
}
