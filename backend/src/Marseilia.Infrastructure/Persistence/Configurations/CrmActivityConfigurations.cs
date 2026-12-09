using Marseilia.Domain.Crm;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class ActivityConfiguration : IEntityTypeConfiguration<Activity>
{
    public void Configure(EntityTypeBuilder<Activity> builder)
    {
        builder.ToTable("Activities", t =>
        {
            t.HasCheckConstraint("CK_Activities_Kind",
                "[Kind] IN ('call','whatsapp','meeting','note','email','viewing','system')");
            t.HasCheckConstraint("CK_Activities_Direction", "[Direction] IS NULL OR [Direction] IN ('in','out')");
            t.HasCheckConstraint("CK_Activities_Subject",
                "[LeadId] IS NOT NULL OR [ContactId] IS NOT NULL OR [PropertyId] IS NOT NULL");
        });

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Direction).HasColumnType("varchar(8)");
        builder.Property(a => a.Kind).HasConversion(
            v => v.ToCode(),
            v => v == "whatsapp" ? ActivityKind.WhatsApp
                : v == "meeting" ? ActivityKind.Meeting
                : v == "note" ? ActivityKind.Note
                : v == "email" ? ActivityKind.Email
                : v == "viewing" ? ActivityKind.Viewing
                : v == "system" ? ActivityKind.System
                : ActivityKind.Call).HasColumnType("varchar(16)");

        builder.HasIndex(a => new { a.LeadId, a.OccurredAtUtc })
            .HasDatabaseName("IX_Activities_Lead")
            .HasFilter("[LeadId] IS NOT NULL")
            .IsDescending(false, true);
        builder.HasIndex(a => new { a.ContactId, a.OccurredAtUtc })
            .HasDatabaseName("IX_Activities_Contact")
            .HasFilter("[ContactId] IS NOT NULL")
            .IsDescending(false, true);
    }
}

public sealed class CrmTaskConfiguration : IEntityTypeConfiguration<CrmTask>
{
    public void Configure(EntityTypeBuilder<CrmTask> builder)
    {
        builder.ToTable("Tasks", t =>
        {
            t.HasCheckConstraint("CK_Tasks_Type",
                "[Type] IN ('call','whatsapp','meeting','viewing','follow_up','document','other')");
            t.HasCheckConstraint("CK_Tasks_Status", "[Status] IN ('open','done','cancelled')");
            t.HasCheckConstraint("CK_Tasks_Subject", "[LeadId] IS NOT NULL OR [PropertyId] IS NOT NULL");
        });

        builder.HasKey(t => t.Id);
        builder.Property(t => t.Title).HasMaxLength(200).IsRequired();
        builder.Property(t => t.SnoozeReason).HasMaxLength(300);
        builder.Property(t => t.Notes).HasMaxLength(1000);
        builder.Property(t => t.RowVersion).IsRowVersion();

        builder.Property(t => t.Type).HasConversion(
            v => v.ToCode(),
            v => v == "whatsapp" ? TaskType.WhatsApp
                : v == "meeting" ? TaskType.Meeting
                : v == "viewing" ? TaskType.Viewing
                : v == "follow_up" ? TaskType.FollowUp
                : v == "document" ? TaskType.Document
                : v == "other" ? TaskType.Other
                : TaskType.Call).HasColumnType("varchar(24)");

        builder.Property(t => t.Status).HasConversion(
            v => v.ToCode(),
            v => v == "done" ? CrmTaskStatus.Done
                : v == "cancelled" ? CrmTaskStatus.Cancelled
                : CrmTaskStatus.Open).HasColumnType("varchar(16)").HasDefaultValue(CrmTaskStatus.Open);

        builder.HasIndex(t => new { t.AssignedAgentId, t.DueAtUtc })
            .HasDatabaseName("IX_Tasks_Due").HasFilter("[Status] = 'open'");
        builder.HasIndex(t => new { t.LeadId, t.DueAtUtc })
            .HasDatabaseName("IX_Tasks_Lead").HasFilter("[LeadId] IS NOT NULL");

        builder.HasOne<Lead>().WithMany().HasForeignKey(t => t.LeadId).HasConstraintName("FK_Tasks_Leads");
        builder.HasOne<Domain.Properties.Property>().WithMany().HasForeignKey(t => t.PropertyId)
            .HasConstraintName("FK_Tasks_Properties");
        builder.HasOne<Domain.Identity.Agent>().WithMany().HasForeignKey(t => t.AssignedAgentId)
            .HasConstraintName("FK_Tasks_Agents");
    }
}

public sealed class ViewingConfiguration : IEntityTypeConfiguration<Viewing>
{
    public void Configure(EntityTypeBuilder<Viewing> builder)
    {
        builder.ToTable("Viewings", t => t.HasCheckConstraint("CK_Viewings_Outcome",
            "[Outcome] IN ('scheduled','attended','no_show','cancelled')"));

        builder.HasKey(v => v.Id);
        builder.Property(v => v.Feedback).HasMaxLength(1000);
        builder.Property(v => v.Outcome).HasConversion(
            v => v.ToCode(),
            v => v == "attended" ? ViewingOutcome.Attended
                : v == "no_show" ? ViewingOutcome.NoShow
                : v == "cancelled" ? ViewingOutcome.Cancelled
                : ViewingOutcome.Scheduled).HasColumnType("varchar(16)").HasDefaultValue(ViewingOutcome.Scheduled);

        builder.HasIndex(v => v.ScheduledAtUtc).HasDatabaseName("IX_Viewings_Schedule")
            .IncludeProperties(v => new { v.LeadId, v.PropertyId });

        builder.HasOne<Lead>().WithMany().HasForeignKey(v => v.LeadId).HasConstraintName("FK_Viewings_Leads");
        builder.HasOne<Domain.Properties.Property>().WithMany().HasForeignKey(v => v.PropertyId)
            .HasConstraintName("FK_Viewings_Properties");
        builder.HasOne<Domain.Identity.Agent>().WithMany().HasForeignKey(v => v.AgentId)
            .HasConstraintName("FK_Viewings_Agents");
    }
}

public sealed class DealConfiguration : IEntityTypeConfiguration<Deal>
{
    public void Configure(EntityTypeBuilder<Deal> builder)
    {
        builder.ToTable("Deals", t =>
        {
            t.HasCheckConstraint("CK_Deals_Type", "[DealType] IN ('sale','rent')");
            t.HasCheckConstraint("CK_Deals_Price", "[AgreedPrice] > 0");
        });

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Currency).HasColumnType("char(3)").IsRequired().HasDefaultValue("EGP");
        builder.Property(d => d.CommissionPercent).HasColumnType("decimal(5,2)");
        builder.Property(d => d.Notes).HasMaxLength(1000);
        builder.Property(d => d.RowVersion).IsRowVersion();
        builder.Property(d => d.DealType).HasConversion(
            v => v.ToCode(),
            v => v == "rent" ? DealType.Rent : DealType.Sale).HasColumnType("varchar(8)");

        builder.HasIndex(d => d.LeadId).IsUnique().HasDatabaseName("UQ_Deals_Lead");
        builder.HasOne<Lead>().WithMany().HasForeignKey(d => d.LeadId).HasConstraintName("FK_Deals_Leads");
        builder.HasOne<Domain.Properties.Property>().WithMany().HasForeignKey(d => d.PropertyId)
            .HasConstraintName("FK_Deals_Properties");
    }
}
