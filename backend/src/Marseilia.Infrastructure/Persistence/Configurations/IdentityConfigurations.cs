using Marseilia.Domain.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("Users");
        builder.HasKey(u => u.Id);
        builder.Property(u => u.Email).HasMaxLength(256).IsRequired();
        builder.Property(u => u.NormalizedEmail).HasMaxLength(256).IsRequired();
        builder.Property(u => u.PasswordHash).HasMaxLength(512).IsRequired();
        builder.Property(u => u.FullName).HasMaxLength(200).IsRequired();
        builder.Property(u => u.PhoneE164).HasColumnType("varchar(20)");
        builder.Property(u => u.RowVersion).IsRowVersion();
        builder.Property(u => u.IsActive).HasDefaultValue(true);
        builder.Property(u => u.AccessFailedCount).HasDefaultValue(0);
        builder.Property(u => u.MustChangePassword).HasDefaultValue(false);
        builder.Property(u => u.SecurityStamp).HasDefaultValueSql("NEWID()");

        builder.HasIndex(u => u.NormalizedEmail).IsUnique().HasDatabaseName("UQ_Users_NormalizedEmail");
        builder.HasIndex(u => u.PhoneE164)
            .IsUnique()
            .HasFilter("[PhoneE164] IS NOT NULL AND [IsDeleted] = 0")
            .HasDatabaseName("UX_Users_PhoneE164");

        builder.HasMany(u => u.Roles).WithOne().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}

public sealed class RoleConfiguration : IEntityTypeConfiguration<Role>
{
    public void Configure(EntityTypeBuilder<Role> builder)
    {
        builder.ToTable("Roles");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Code).HasColumnType("varchar(32)").IsRequired();
        builder.Property(r => r.NameAr).HasMaxLength(100).IsRequired();
        builder.Property(r => r.Description).HasMaxLength(400);
        builder.HasIndex(r => r.Code).IsUnique().HasDatabaseName("UQ_Roles_Code");
    }
}

public sealed class PermissionConfiguration : IEntityTypeConfiguration<Permission>
{
    public void Configure(EntityTypeBuilder<Permission> builder)
    {
        builder.ToTable("Permissions");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Code).HasColumnType("varchar(80)").IsRequired();
        builder.Property(p => p.Module).HasColumnType("varchar(32)").IsRequired();
        builder.Property(p => p.NameAr).HasMaxLength(150).IsRequired();
        builder.HasIndex(p => p.Code).IsUnique().HasDatabaseName("UQ_Permissions_Code");
    }
}

public sealed class UserRoleConfiguration : IEntityTypeConfiguration<UserRole>
{
    public void Configure(EntityTypeBuilder<UserRole> builder)
    {
        builder.ToTable("UserRoles");
        builder.HasKey(ur => new { ur.UserId, ur.RoleId });
        builder.HasOne<Role>().WithMany().HasForeignKey(ur => ur.RoleId).HasConstraintName("FK_UserRoles_Roles");
        builder.HasIndex(ur => ur.RoleId).HasDatabaseName("IX_UserRoles_RoleId");
    }
}

public sealed class RolePermissionConfiguration : IEntityTypeConfiguration<RolePermission>
{
    public void Configure(EntityTypeBuilder<RolePermission> builder)
    {
        builder.ToTable("RolePermissions");
        builder.HasKey(rp => new { rp.RoleId, rp.PermissionId });
        builder.HasOne<Role>().WithMany().HasForeignKey(rp => rp.RoleId).HasConstraintName("FK_RolePermissions_Roles");
        builder.HasOne<Permission>().WithMany().HasForeignKey(rp => rp.PermissionId)
            .HasConstraintName("FK_RolePermissions_Permissions");
    }
}

public sealed class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> builder)
    {
        builder.ToTable("RefreshTokens");
        builder.HasKey(t => t.Id);
        builder.Property(t => t.TokenHash).HasColumnType("char(64)").IsRequired();
        builder.Property(t => t.CreatedByIpHash).HasColumnType("char(64)");
        builder.Property(t => t.RevokedReason).HasColumnType("varchar(40)");
        builder.Property(t => t.ReplacedByTokenHash).HasColumnType("char(64)");
        builder.HasIndex(t => t.TokenHash).IsUnique().HasDatabaseName("UQ_RefreshTokens_TokenHash");
        builder.HasIndex(t => new { t.UserId, t.ExpiresAtUtc })
            .HasDatabaseName("IX_RefreshTokens_UserId")
            .IsDescending(false, true);
        builder.HasOne<User>().WithMany().HasForeignKey(t => t.UserId)
            .HasConstraintName("FK_RefreshTokens_Users");
    }
}

public sealed class AgentConfiguration : IEntityTypeConfiguration<Agent>
{
    public void Configure(EntityTypeBuilder<Agent> builder)
    {
        builder.ToTable("Agents", t => t.HasCheckConstraint(
            "CK_Agents_PublicNeedsConsent",
            "[IsPubliclyListed] = 0 OR [PublicConsentAtUtc] IS NOT NULL"));
        builder.HasKey(a => a.Id);
        builder.Property(a => a.DisplayNameAr).HasMaxLength(120).IsRequired();
        builder.Property(a => a.DisplayNameEn).HasMaxLength(120);
        builder.Property(a => a.WhatsAppE164).HasColumnType("varchar(20)");
        builder.Property(a => a.RowVersion).IsRowVersion();
        builder.Property(a => a.IsPubliclyListed).HasDefaultValue(false);
        builder.Property(a => a.IsActive).HasDefaultValue(true);
        builder.HasIndex(a => a.UserId).IsUnique().HasDatabaseName("UQ_Agents_UserId");
        builder.HasOne<User>().WithMany().HasForeignKey(a => a.UserId).HasConstraintName("FK_Agents_Users");
    }
}
