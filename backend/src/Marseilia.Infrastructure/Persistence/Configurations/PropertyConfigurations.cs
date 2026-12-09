using Marseilia.Domain.Reference;
using Marseilia.Domain.Properties;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class PropertyConfiguration : IEntityTypeConfiguration<Property>
{
    public void Configure(EntityTypeBuilder<Property> builder)
    {
        builder.ToTable("Properties", t =>
        {
            t.HasCheckConstraint("CK_Properties_ListingType", "[ListingType] IN ('sale','rent')");
            t.HasCheckConstraint("CK_Properties_Status",
                "[Status] IN ('draft','available','reserved','sold','rented','withdrawn')");
            t.HasCheckConstraint("CK_Properties_Finishing",
                "[Finishing] IN ('none','semi','fully','super_lux','ultra_lux','unknown')");
            t.HasCheckConstraint("CK_Properties_Delivery",
                "[DeliveryStatus] IS NULL OR [DeliveryStatus] IN ('ready','semi_finished','off_plan')");
            t.HasCheckConstraint("CK_Properties_RentPeriod",
                "[RentPeriod] IS NULL OR ([ListingType] = 'rent' AND [RentPeriod] IN ('month','year'))");
            t.HasCheckConstraint("CK_Properties_Price", "[Price] IS NULL OR [Price] >= 0");
            t.HasCheckConstraint("CK_Properties_Area", "[AreaSqm] IS NULL OR [AreaSqm] > 0");
            t.HasCheckConstraint("CK_Properties_Beds", "[Bedrooms] IS NULL OR [Bedrooms] BETWEEN 0 AND 20");
            t.HasCheckConstraint("CK_Properties_Source",
                "[SourceKind] IN ('owner','developer','partner_office','internal')");
        });

        builder.HasKey(p => p.Id);
        builder.Property(p => p.ReferenceCode).HasColumnType("varchar(16)").IsRequired();
        builder.Property(p => p.Slug).HasColumnType("varchar(200)").IsRequired();
        builder.Property(p => p.TitleAr).HasMaxLength(200).IsRequired();
        builder.Property(p => p.TitleEn).HasMaxLength(200);
        builder.Property(p => p.SearchText).HasMaxLength(600);
        builder.Property(p => p.Currency).HasColumnType("char(3)").IsRequired().HasDefaultValue("EGP");
        builder.Property(p => p.AddressText).HasMaxLength(300);
        builder.Property(p => p.Latitude).HasColumnType("decimal(9,6)");
        builder.Property(p => p.Longitude).HasColumnType("decimal(9,6)");
        builder.Property(p => p.AreaSqm).HasColumnType("decimal(8,2)");
        builder.Property(p => p.SourceDetail).HasMaxLength(300);
        builder.Property(p => p.RowVersion).IsRowVersion();

        builder.Property(p => p.Status).HasConversion(
            v => v.ToCode(),
            v => PropertyEnumCodes.StatusFromCode(v)).HasColumnType("varchar(16)").HasDefaultValue(PropertyStatus.Draft);
        builder.Property(p => p.ListingType).HasConversion(
            v => v.ToCode(),
            v => PropertyEnumCodes.ListingTypeFromCode(v)).HasColumnType("varchar(8)");
        builder.Property(p => p.Finishing).HasConversion(
            v => v.ToCode(),
            v => PropertyEnumCodes.FinishingFromCode(v)).HasColumnType("varchar(16)");
        builder.Property(p => p.DeliveryStatus).HasConversion(
            v => v.HasValue ? v.Value.ToCode() : null,
            v => PropertyEnumCodes.DeliveryStatusFromCode(v)).HasColumnType("varchar(24)");
        builder.Property(p => p.RentPeriod).HasConversion(
            v => v.HasValue ? v.Value.ToCode() : null,
            v => PropertyEnumCodes.RentPeriodFromCode(v)).HasColumnType("varchar(8)");
        builder.Property(p => p.SourceKind).HasConversion(
            v => v.ToCode(),
            v => PropertyEnumCodes.SourceKindFromCode(v)).HasColumnType("varchar(16)");

        builder.HasIndex(p => p.ReferenceCode).IsUnique().HasDatabaseName("UQ_Properties_ReferenceCode");
        builder.HasIndex(p => p.Slug).IsUnique().HasDatabaseName("UQ_Properties_Slug");
        builder.HasIndex(p => new { p.Status, p.ListingType, p.PublishedAtUtc })
            .HasDatabaseName("IX_Properties_PublicList")
            .HasFilter("[IsDeleted] = 0 AND [Status] IN ('available','reserved')")
            .IsDescending(false, false, true)
            .IncludeProperties(p => new { p.Price, p.LocationId, p.PropertyTypeId, p.AreaSqm, p.Bedrooms });
        builder.HasIndex(p => new { p.ListingType, p.PropertyTypeId, p.LocationId, p.Price })
            .HasDatabaseName("IX_Properties_Filter")
            .HasFilter("[IsDeleted] = 0");
        builder.HasIndex(p => p.SearchText).HasDatabaseName("IX_Properties_Search").HasFilter("[IsDeleted] = 0");
        builder.HasIndex(p => new { p.AssignedAgentId, p.Status })
            .HasDatabaseName("IX_Properties_Agent").HasFilter("[IsDeleted] = 0");
        builder.HasIndex(p => p.ProjectId)
            .HasDatabaseName("IX_Properties_Project")
            .HasFilter("[ProjectId] IS NOT NULL AND [IsDeleted] = 0");

        builder.HasOne<Domain.Reference.PropertyType>().WithMany().HasForeignKey(p => p.PropertyTypeId)
            .HasConstraintName("FK_Properties_PropertyTypes").OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Domain.Reference.Location>().WithMany().HasForeignKey(p => p.LocationId)
            .HasConstraintName("FK_Properties_Locations").OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Domain.Reference.Project>().WithMany().HasForeignKey(p => p.ProjectId)
            .HasConstraintName("FK_Properties_Projects");
        builder.HasOne<Domain.Crm.Contact>().WithMany().HasForeignKey(p => p.OwnerContactId)
            .HasConstraintName("FK_Properties_Owner");
        builder.HasOne<Domain.Identity.Agent>().WithMany().HasForeignKey(p => p.AssignedAgentId)
            .HasConstraintName("FK_Properties_Agent");

        builder.HasMany(p => p.Media).WithOne().HasForeignKey(m => m.PropertyId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(p => p.Amenities).WithOne().HasForeignKey(a => a.PropertyId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(p => p.History).WithOne().HasForeignKey(h => h.PropertyId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class PropertyAmenityConfiguration : IEntityTypeConfiguration<PropertyAmenity>
{
    public void Configure(EntityTypeBuilder<PropertyAmenity> builder)
    {
        builder.ToTable("PropertyAmenities");
        builder.HasKey(pa => new { pa.PropertyId, pa.AmenityId });
        builder.HasOne<Amenity>().WithMany().HasForeignKey(pa => pa.AmenityId)
            .HasConstraintName("FK_PropertyAmenities_Amenities");
    }
}

public sealed class PropertyMediaConfiguration : IEntityTypeConfiguration<PropertyMedia>
{
    public void Configure(EntityTypeBuilder<PropertyMedia> builder)
    {
        builder.ToTable("PropertyMedia", t => t.HasCheckConstraint("CK_PropertyMedia_Size", "[ByteSize] > 0"));
        builder.HasKey(m => m.Id);
        builder.Property(m => m.StorageKey).HasColumnType("varchar(300)").IsRequired();
        builder.Property(m => m.ContentType).HasColumnType("varchar(64)").IsRequired();
        builder.Property(m => m.AltAr).HasMaxLength(200);
        builder.HasIndex(m => m.PropertyId).IsUnique()
            .HasFilter("[IsPrimary] = 1")
            .HasDatabaseName("UX_PropertyMedia_OnePrimary");
        builder.HasIndex(m => new { m.PropertyId, m.SortOrder }).HasDatabaseName("IX_PropertyMedia_Order");
    }
}

public sealed class PropertyStatusHistoryConfiguration : IEntityTypeConfiguration<PropertyStatusHistory>
{
    public void Configure(EntityTypeBuilder<PropertyStatusHistory> builder)
    {
        builder.ToTable("PropertyStatusHistory");
        builder.HasKey(h => h.Id);
        builder.Property(h => h.OldStatus).HasConversion(
            v => v.HasValue ? v.Value.ToCode() : null,
            v => v == null ? null : PropertyEnumCodes.StatusFromCode(v)).HasColumnType("varchar(16)");
        builder.Property(h => h.NewStatus).HasConversion(
            v => v.HasValue ? v.Value.ToCode() : null,
            v => v == null ? null : PropertyEnumCodes.StatusFromCode(v)).HasColumnType("varchar(16)");
        builder.Property(h => h.Note).HasMaxLength(500);
        builder.HasIndex(h => new { h.PropertyId, h.ChangedAtUtc })
            .HasDatabaseName("IX_PSH_Property")
            .IsDescending(false, true);
    }
}
