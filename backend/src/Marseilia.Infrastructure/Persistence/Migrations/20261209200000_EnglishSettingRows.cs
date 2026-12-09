using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Data only: no table changes, so the model snapshot is untouched. The English rows are
    /// inserts and the branch addresses are guarded updates, which makes a second run a no-op.
    /// </summary>
    public partial class EnglishSettingRows : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
-- English rows for the public settings, and the branches in the group's own English wording.
--
-- Read from the group's own pages on 2026-12-09: marseilia.com/ar/contact-us/ for the Arabic
-- settings, marseilia.com/contact-us/ for the branch addresses in English. The group's English
-- contact page does not list this office at all, so the office's own address and hours below are
-- our translation of the Arabic row, not the group's words, and they carry Probable for it.
--
-- Every statement is guarded. The settings are inserts, so a row the owner edits in the dashboard
-- is never overwritten: an existing English row is left exactly as it is. The branch updates fire
-- only while the row still holds the English address we seeded, so an address he corrected stays
-- corrected. Nothing here deletes anything.
INSERT INTO dbo.SiteSettings (SettingKey, Locale, GroupName, ValueText, ValueType, DescriptionAr, IsPublic, VerificationStatus, UpdatedAtUtc)
SELECT v.SettingKey, N'en', v.GroupName, v.ValueText, v.ValueType, v.Note, 1, v.Status, SYSUTCDATETIME()
  FROM (VALUES
        (N'identity.groupNameAr',      N'identity', N'Marseilia Group', N'string', N'English wording of the group name', N'Probable'),
        (N'identity.marseiliaRelation', N'identity', N'A branch of Marseilia Group', N'string', N'English wording of the relation line', N'Probable'),
        (N'identity.servicesAr',       N'identity', N'Real-estate investment, general contracting, tourism investment, and hotel and restaurant management', N'string', N'English wording of the service list the footer shows', N'Probable'),
        (N'identity.categoryAr',       N'identity', N'Real estate consultant', N'string', N'English wording of the published category', N'Probable'),
        (N'identity.linkedProjectAr',  N'identity', N'Al Mahalla Grand View Compound', N'string', N'Our translation of the linked project name', N'Probable'),
        (N'contact.addressAr',         N'contact',  N'Shukry Al-Qawwatly Street, Al Mahalla Al Kubra, Gharbia', N'string', N'Our translation of the street and city line', N'Probable'),
        (N'contact.addressFull',       N'contact',  N'10 Shukry Al-Qawwatly Street, first floor, above the Arab African International Bank, Al Mahalla Al Kubra, Gharbia', N'string', N'Our translation of the full address', N'Probable'),
        (N'contact.hours',             N'contact',  N'Sunday to Thursday, 10:00 am to 7:00 pm', N'string', N'Our translation of the opening hours', N'Probable'),
        (N'seo.siteName',              N'seo',      N'Marseilia', N'string', N'English site name', N'Probable'),
        (N'seo.titleSuffix',           N'seo',      N'| Marseilia', N'string', N'English title suffix', N'Probable')
       ) AS v (SettingKey, GroupName, ValueText, ValueType, Note, Status)
 WHERE NOT EXISTS (
        SELECT 1 FROM dbo.SiteSettings s
         WHERE s.SettingKey = v.SettingKey AND s.Locale = N'en');

/* The branch addresses, in the group's own English wording from its English contact page. */
UPDATE dbo.Branches
   SET AddressEn = N'17 Syria St. above commercial international bank (CIB) - Roushdy - Alexandria',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = 'alexandria'
   AND AddressEn = N'17 Syria St, above the Commercial International Bank (CIB), Rushdy, Alexandria';

UPDATE dbo.Branches
   SET AddressEn = N'154 El Orouba St. Misr El Gedida',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = 'nasr-city'
   AND AddressEn = N'154 El Oroba St, Heliopolis';

UPDATE dbo.Branches
   SET AddressEn = N'Waslet Dahshur Rd - Beverly Hills - The Strip Mall - Store no. F11',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = 'sheikh-zayed'
   AND AddressEn = N'Dahshour link road, Beverly Hills, The Strip mall, unit F11';

UPDATE dbo.Branches
   SET AddressEn = N'76 Gameet El Dowel El Arabia St. - above the united bank',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = 'tagamoa'
   AND AddressEn = N'76 Gamea El Dol El Arabeya St, above the United Bank';
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // No Down: removing these rows would mean deleting content the owner may since have
            // edited, and a migration that deletes content is not one this project ships.
        }
    }
}
