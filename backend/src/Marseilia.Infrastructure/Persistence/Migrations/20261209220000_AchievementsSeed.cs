using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Data only: no table changes, so the model snapshot is untouched. Eight guarded inserts, so a
    /// second run changes nothing and an item the owner edits afterwards is never overwritten.
    /// </summary>
    public partial class AchievementsSeed : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"-- The eight items the group prints on its own achievements page, kept as it prints them.
--
-- Read on 2026-12-09 from https://marseilia.com/ar/achievements/ . Each row carries the group's own
-- name for the item and, where the page prints one, the single line under it. Where that line is an
-- address it is the location line, and where it describes the place it is the description; the words
-- are never rewritten, split or merged.
--
-- Nothing here is a number we chose: the page prints no investment value, no land area and no count
-- of branches or projects, and none is added. The distances in two of the location lines are the
-- group's own words about where those resorts are, and they stay exactly as printed.
--
-- No image is attached. The group's marks and photographs are the group's, and the table refuses an
-- image without a recorded right, so ImageUrl and ImageRightsNote are both null until the office
-- says otherwise.
--
-- VerificationStatus is Confirmed because the source is the group's own page, and SourceUrl is that
-- page, so every line can be checked against where it came from.
--
-- Guarded on the slug, so a second run inserts nothing, and nothing is ever deleted or updated: an
-- item the office edits in the dashboard keeps its edit.
INSERT INTO dbo.Achievements (Slug, NameAr, NameEn, Kind, LocationLineAr, DescriptionAr, SourceUrl, ImageUrl, ImageRightsNote, SortOrder, IsPublished, VerificationStatus, LastVerifiedAtUtc, CreatedAtUtc, UpdatedAtUtc, IsDeleted)
SELECT v.Slug, v.NameAr, NULL, v.Kind, v.LocationLineAr, v.DescriptionAr, v.SourceUrl, NULL, NULL, v.SortOrder, 1, N'Confirmed', CAST('2026-12-09T00:00:00+02:00' AS datetimeoffset), SYSUTCDATETIME(), SYSUTCDATETIME(), 0
  FROM (VALUES
        (N'marseilia-beach-4-sidi-abdel-rahman', N'مرسيليا بيتش 4 (سيدي عبد الرحمن)', CAST(0 AS int), N'طريق الإسكندرية الساحل الشمالي', CAST(NULL AS nvarchar(600)), N'https://marseilia.com/ar/achievements/', CAST(0 AS smallint)),
        (N'florence-mega-mall', N'فلورنس ميجا مول', CAST(1 AS int), CAST(NULL AS nvarchar(300)), N'وجهة تجارية وترفيهية فريدة في قلب الإسكندرية', N'https://marseilia.com/ar/achievements/', CAST(1 AS smallint)),
        (N'marseilia-bouquet', N'مرسيليا بوكيه', CAST(0 AS int), N'عند الكيلو 75 على طريق الإسكندرية - مطروح', CAST(NULL AS nvarchar(600)), N'https://marseilia.com/ar/achievements/', CAST(2 AS smallint)),
        (N'marseilia-alam-el-roum-resort', N'منتجع مرسيليا علم الروم', CAST(0 AS int), N'يقع على بُعد 290 كم غرب الإسكندرية و429 كم من القاهرة', CAST(NULL AS nvarchar(600)), N'https://marseilia.com/ar/achievements/', CAST(3 AS smallint)),
        (N'blue-bay-asia-resort-ain-sokhna', N'منتجع بلو باي آسيا – العين السخنة', CAST(0 AS int), N'على بُعد 140 كم فقط من القاهرة عبر طريق القاهرة – العين السخنة', CAST(NULL AS nvarchar(600)), N'https://marseilia.com/ar/achievements/', CAST(4 AS smallint)),
        (N'marseilia-florence-montazah', N'مرسيليا فلورانس المنتزه', CAST(0 AS int), N'يقع مرسيليا فلورانس المنتزه في قلب الإسكندرية', CAST(NULL AS nvarchar(600)), N'https://marseilia.com/ar/achievements/', CAST(5 AS smallint)),
        (N'marseilia-land-el-alamein', N'مرسيليا لاند العلمين', CAST(0 AS int), N'في قلب العلمين', CAST(NULL AS nvarchar(600)), N'https://marseilia.com/ar/achievements/', CAST(6 AS smallint)),
        (N'marseilia-malls-north-coast', N'مولات مرسيليا – الساحل الشمالي', CAST(1 AS int), N'الساحل الشمالي', CAST(NULL AS nvarchar(600)), N'https://marseilia.com/ar/achievements/', CAST(7 AS smallint))
       ) AS v (Slug, NameAr, Kind, LocationLineAr, DescriptionAr, SourceUrl, SortOrder)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.Achievements a WHERE a.Slug = v.Slug);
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
