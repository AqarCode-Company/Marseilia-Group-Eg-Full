using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Data only: no table changes, so the model snapshot is untouched. Eleven guarded inserts, so a
    /// second run changes nothing and a project the owner edits afterwards is never overwritten.
    /// </summary>
    public partial class ProjectsSeed : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"-- The eleven projects the group lists on its own site, kept as it names them.
--
-- Read on 2026-12-09 from https://marseilia.com/project/... and the Arabic pages behind those
-- addresses, together with the Arabic achievements page for the names it prints there. The slug of
-- each row is the group's own address for the project, so every row can be traced back to the page
-- it came from, and NameAr is the name the group prints for it in Arabic.
--
-- One project their site lists is not here: /project/beach-2/ has no Arabic page and no Arabic name
-- anywhere on the Arabic site. Its name in Arabic would be ours, not the group's, so it waits for
-- the office to name it rather than carrying a name we invented.
--
-- No description, no delivery date and no figure of any kind is seeded. Their project pages print
-- areas, unit counts and building ratios, and none of that belongs in a row we write; the office
-- fills it in the dashboard. StatusCode is unverified for every row because the group's pages do
-- not state which projects are ready and which are under construction, and a status we guessed
-- would be a claim about their business.
--
-- VerificationStatus is Confirmed: the names and the addresses are the group's own, on its own site.
--
-- Guarded on the slug, so a second run inserts nothing, and nothing is ever deleted or updated: a
-- project the office edits in the dashboard keeps its edit.
INSERT INTO dbo.Projects (DeveloperId, NameAr, NameEn, Slug, LocationId, DescriptionAr, DeliveryDate, StatusCode, IsPublished, VerificationStatus, CreatedAtUtc, UpdatedAtUtc, IsDeleted)
SELECT NULL, v.NameAr, v.NameEn, v.Slug, NULL, NULL, NULL, N'unverified', 1, N'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME(), 0
  FROM (VALUES
        (N'marseilia-malls-north-coast', N'مولات مرسيليا – الساحل الشمالي', N'Marseilia Malls-North Coast'),
        (N'marseilia-land-el-alamein', N'مرسيليا لاند العلمين', N'Marseilia Land El Alamein'),
        (N'marseilia-florence-el-montazah', N'مرسيليا فلورانس المنتزه', N'Marseilia Florence El Montazah'),
        (N'bluebay-asia-elsokhna', N'منتجع بلو باي آسيا – العين السخنة', N'BlueBay-Asia Elsokhna'),
        (N'marseilia-alam-el-roum-resort', N'منتجع مرسيليا علم الروم', N'Marseilia Alam El Roum Resort'),
        (N'marseilia-bouquet', N'مرسيليا بوكيه', N'Marseilia Bouquet'),
        (N'florence-mega-mall', N'فلورنس ميجا مول', N'Florence Mega Mall'),
        (N'marseilia-beach-4-sidi-abd-el-rahman', N'مرسيليا بيتش 4 (سيدي عبد الرحمن)', N'Marseilia Beach 4 (Sidi Abd El Rahman)'),
        (N'golden-yard', N'جولدن يارد', N'Golden Yard'),
        (N'hayat-marseilia', N'حياة مرسيليا', N'Hayat Marseilia'),
        (N'marseilia-beach-5-ras-el-hekma', N'مرسيليا بيتش 5 رأس الحكمة', N'Marseilia Beach 5 RAS EL HEKMA')
       ) AS v (Slug, NameAr, NameEn)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.Projects p WHERE p.Slug = v.Slug);
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // No Down: removing these rows would delete content the owner may since have edited,
            // and a migration that deletes content is not one this project ships.
        }
    }
}
