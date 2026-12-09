using Marseilia.Domain.Reference;
using Marseilia.Domain.Crm;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Marseilia.Infrastructure.Persistence.Configurations;

public sealed class ContactConfiguration : IEntityTypeConfiguration<Contact>
{
    public void Configure(EntityTypeBuilder<Contact> builder)
    {
        builder.ToTable("Contacts", t => t.HasCheckConstraint("CK_Contacts_Phone", "[PhoneE164] LIKE '+20%'"));
        builder.HasKey(c => c.Id);
        builder.Property(c => c.FullName).HasMaxLength(160).IsRequired();
        builder.Property(c => c.PhoneRaw).HasMaxLength(40).IsRequired();
        builder.Property(c => c.PhoneE164).HasColumnType("varchar(20)").IsRequired();
        builder.Property(c => c.PhoneAltE164).HasColumnType("varchar(20)");
        builder.Property(c => c.Email).HasMaxLength(256);
        builder.Property(c => c.ConsentVersion).HasMaxLength(20);
        builder.Property(c => c.RowVersion).IsRowVersion();

        builder.HasIndex(c => c.PhoneE164).IsUnique().HasFilter("[IsDeleted] = 0")
            .HasDatabaseName("UX_Contacts_PhoneE164");
        builder.HasIndex(c => c.FullName).HasFilter("[IsDeleted] = 0").HasDatabaseName("IX_Contacts_Name");
    }
}

public sealed class InquiryConfiguration : IEntityTypeConfiguration<Inquiry>
{
    public void Configure(EntityTypeBuilder<Inquiry> builder)
    {
        builder.ToTable("Inquiries", t =>
        {
            t.HasCheckConstraint("CK_Inquiries_Kind",
                "[Kind] IN ('property_enquiry','buyer_request','owner_request','contact_message','whatsapp_click')");
            t.HasCheckConstraint("CK_Inquiries_Status",
                "[Status] IN ('new','linked','duplicate','spam','discarded')");
            t.HasCheckConstraint("CK_Inquiries_Consent",
                "[Kind] = 'whatsapp_click' OR [ConsentAtUtc] IS NOT NULL");
        });

        builder.HasKey(i => i.Id);
        builder.Property(i => i.PublicReference).HasColumnType("varchar(24)").IsRequired();
        builder.Property(i => i.FullName).HasMaxLength(160);
        builder.Property(i => i.PhoneRaw).HasMaxLength(40);
        builder.Property(i => i.PhoneE164).HasColumnType("varchar(20)");
        builder.Property(i => i.Email).HasMaxLength(256);
        builder.Property(i => i.Message).HasMaxLength(2000);
        builder.Property(i => i.SourceDetail).HasMaxLength(300);
        builder.Property(i => i.ConsentVersion).HasMaxLength(20);
        builder.Property(i => i.UserAgentHash).HasColumnType("char(64)");
        builder.Property(i => i.IpHash).HasColumnType("char(64)");

        builder.Property(i => i.Kind).HasConversion(
            v => v.ToCode(),
            v => v == "buyer_request" ? InquiryKind.BuyerRequest
                : v == "owner_request" ? InquiryKind.OwnerRequest
                : v == "contact_message" ? InquiryKind.ContactMessage
                : v == "whatsapp_click" ? InquiryKind.WhatsAppClick
                : InquiryKind.PropertyEnquiry).HasColumnType("varchar(24)");

        builder.Property(i => i.Status).HasConversion(
            v => v.ToCode(),
            v => v == "linked" ? InquiryStatus.Linked
                : v == "duplicate" ? InquiryStatus.Duplicate
                : v == "spam" ? InquiryStatus.Spam
                : v == "discarded" ? InquiryStatus.Discarded
                : InquiryStatus.New).HasColumnType("varchar(16)").HasDefaultValue(InquiryStatus.New);

        builder.HasIndex(i => i.PublicReference).IsUnique().HasDatabaseName("UQ_Inquiries_PublicReference");
        builder.HasIndex(i => i.CreatedAtUtc).IsDescending().HasDatabaseName("IX_Inquiries_Created");
        builder.HasIndex(i => new { i.Status, i.CreatedAtUtc })
            .HasDatabaseName("IX_Inquiries_Unlinked")
            .HasFilter("[LeadId] IS NULL")
            .IsDescending(false, true);

        builder.HasOne<Domain.Properties.Property>().WithMany().HasForeignKey(i => i.PropertyId)
            .HasConstraintName("FK_Inquiries_Properties");
        builder.HasOne<Domain.Reference.Project>().WithMany().HasForeignKey(i => i.ProjectId)
            .HasConstraintName("FK_Inquiries_Projects");
        builder.HasOne<LeadSource>().WithMany().HasForeignKey(i => i.SourceId)
            .HasConstraintName("FK_Inquiries_Sources");
        builder.HasOne<Lead>().WithMany().HasForeignKey(i => i.LeadId)
            .HasConstraintName("FK_Inquiries_Leads");
    }
}

public sealed class LeadConfiguration : IEntityTypeConfiguration<Lead>
{
    public void Configure(EntityTypeBuilder<Lead> builder)
    {
        builder.ToTable("Leads", t =>
        {
            t.HasCheckConstraint("CK_Leads_Intent", "[Intent] IN ('buy','rent','sell','invest','other')");
            t.HasCheckConstraint("CK_Leads_Stage",
                "[Stage] IN ('new','contacted','qualified','viewing','offer','won','lost')");
            t.HasCheckConstraint("CK_Leads_LostReason",
                "[LostReasonCode] IS NULL OR [LostReasonCode] IN ('price_too_high','chose_other_office'," +
                "'chose_other_property','financing_failed','no_response','not_ready','other')");
            t.HasCheckConstraint("CK_Leads_Budget",
                "[BudgetMin] IS NULL OR [BudgetMax] IS NULL OR [BudgetMin] <= [BudgetMax]");
        });

        builder.HasKey(l => l.Id);
        builder.Property(l => l.PreferredLocationIds).HasMaxLength(200);
        builder.Property(l => l.Timeline).HasMaxLength(24);
        builder.Property(l => l.SourceDetail).HasMaxLength(300);
        builder.Property(l => l.RowVersion).IsRowVersion();

        builder.Property(l => l.Intent).HasConversion(
            v => v.ToCode(),
            v => v == "rent" ? LeadIntent.Rent
                : v == "sell" ? LeadIntent.Sell
                : v == "invest" ? LeadIntent.Invest
                : v == "other" ? LeadIntent.Other
                : LeadIntent.Buy).HasColumnType("varchar(16)");

        builder.Property(l => l.Stage).HasConversion(
            v => v.ToCode(),
            v => CrmEnumCodes.StageFromCode(v)).HasColumnType("varchar(16)").HasDefaultValue(LeadStage.New);

        builder.Property(l => l.LostReasonCode).HasConversion(
            v => v.HasValue ? v.Value.ToCode() : null,
            v => CrmEnumCodes.LostReasonFromCode(v)).HasColumnType("varchar(32)");

        builder.Property(l => l.NextActionType).HasConversion(
            v => v.HasValue ? v.Value.ToCode() : null,
            v => v == null ? null
                : v == "whatsapp" ? TaskType.WhatsApp
                : v == "meeting" ? TaskType.Meeting
                : v == "viewing" ? TaskType.Viewing
                : v == "follow_up" ? TaskType.FollowUp
                : v == "document" ? TaskType.Document
                : v == "other" ? TaskType.Other
                : TaskType.Call).HasColumnType("varchar(24)");

        builder.HasIndex(l => new { l.Stage, l.NextActionAtUtc })
            .HasDatabaseName("IX_Leads_Queue")
            .HasFilter("[ClosedAtUtc] IS NULL AND [IsDeleted] = 0")
            .IncludeProperties(l => new { l.AssignedAgentId, l.ContactId });
        builder.HasIndex(l => new { l.AssignedAgentId, l.Stage })
            .HasDatabaseName("IX_Leads_Agent").HasFilter("[IsDeleted] = 0");
        builder.HasIndex(l => l.PropertyId)
            .HasDatabaseName("IX_Leads_Property").HasFilter("[PropertyId] IS NOT NULL AND [IsDeleted] = 0");
        builder.HasIndex(l => l.ContactId).HasDatabaseName("IX_Leads_Contact");

        builder.HasOne(l => l.Contact).WithMany().HasForeignKey(l => l.ContactId)
            .HasConstraintName("FK_Leads_Contacts").OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Domain.Properties.Property>().WithMany().HasForeignKey(l => l.PropertyId)
            .HasConstraintName("FK_Leads_Properties");
        builder.HasOne<Domain.Reference.Project>().WithMany().HasForeignKey(l => l.ProjectId)
            .HasConstraintName("FK_Leads_Projects");
        builder.HasOne<LeadSource>().WithMany().HasForeignKey(l => l.SourceId).HasConstraintName("FK_Leads_Sources");
        builder.HasOne<Domain.Identity.Agent>().WithMany().HasForeignKey(l => l.AssignedAgentId)
            .HasConstraintName("FK_Leads_Agents");
    }
}
