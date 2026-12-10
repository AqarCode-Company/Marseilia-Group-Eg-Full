using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Data only: the places the group's own project pages name, and the link from each of the
    /// eleven seeded projects to its place. No table changes, so the model snapshot is untouched.
    /// </summary>
    public partial class GroupProjectLocations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"-- Where the group's own pages say each project is.
--
-- Read on 2026-12-10 from https://marseilia.com/ar/project/<slug>/ (eleven pages) and the two
-- listing pages /ar/current-projects and /ar/achievements. Each place below is the location line
-- that page prints for that project. One link is an inference and is marked as one: مرسيليا بوكيه
-- has no place name on any page, only ""الكيلو 75 على طريق الإسكندرية - مطروح"", which is the
-- North Coast coastal road.
--
-- What is deliberately left alone, because no page states it: a developer for any project, a
-- delivery date, a unit type, a unit area, a bedroom count, a price, a payment plan. Those columns
-- stay NULL and StatusCode stays unverified, for the reason 20261209230000_ProjectsSeed records.
--
-- Guarded twice: a place is inserted only when it is missing, and a project is linked only while
-- its LocationId is still NULL, so a project the office has since edited keeps its edit.

DECLARE @northCoast int, @alexandria int, @capital int, @sokhna int, @matrouh int;
DECLARE @rasElHekma int, @elAlamein int, @sidiAbdElRahman int, @elMontazah int;

SELECT @northCoast = Id FROM dbo.Locations WHERE ParentId IS NULL AND NameAr = N'الساحل الشمالي' AND IsActive = 1;
IF @northCoast IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (NULL, 'city', N'الساحل الشمالي', N'North Coast', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @northCoast = SCOPE_IDENTITY();
END

SELECT @alexandria = Id FROM dbo.Locations WHERE ParentId IS NULL AND NameAr = N'الإسكندرية' AND IsActive = 1;
IF @alexandria IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (NULL, 'city', N'الإسكندرية', N'Alexandria', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @alexandria = SCOPE_IDENTITY();
END

SELECT @capital = Id FROM dbo.Locations WHERE ParentId IS NULL AND NameAr = N'العاصمة الإدارية الجديدة' AND IsActive = 1;
IF @capital IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (NULL, 'city', N'العاصمة الإدارية الجديدة', N'New Administrative Capital', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @capital = SCOPE_IDENTITY();
END

SELECT @sokhna = Id FROM dbo.Locations WHERE ParentId IS NULL AND NameAr = N'العين السخنة' AND IsActive = 1;
IF @sokhna IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (NULL, 'city', N'العين السخنة', N'Ain Sokhna', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @sokhna = SCOPE_IDENTITY();
END

SELECT @matrouh = Id FROM dbo.Locations WHERE ParentId IS NULL AND NameAr = N'مرسى مطروح' AND IsActive = 1;
IF @matrouh IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (NULL, 'city', N'مرسى مطروح', N'Marsa Matrouh', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @matrouh = SCOPE_IDENTITY();
END

SELECT @rasElHekma = Id FROM dbo.Locations WHERE ParentId = @northCoast AND NameAr = N'رأس الحكمة' AND IsActive = 1;
IF @rasElHekma IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (@northCoast, 'district', N'رأس الحكمة', N'Ras El Hekma', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @rasElHekma = SCOPE_IDENTITY();
END

SELECT @elAlamein = Id FROM dbo.Locations WHERE ParentId = @northCoast AND NameAr = N'العلمين' AND IsActive = 1;
IF @elAlamein IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (@northCoast, 'district', N'العلمين', N'El Alamein', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @elAlamein = SCOPE_IDENTITY();
END

SELECT @sidiAbdElRahman = Id FROM dbo.Locations WHERE ParentId = @northCoast AND NameAr = N'سيدي عبد الرحمن' AND IsActive = 1;
IF @sidiAbdElRahman IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (@northCoast, 'district', N'سيدي عبد الرحمن', N'Sidi Abd El Rahman', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @sidiAbdElRahman = SCOPE_IDENTITY();
END

SELECT @elMontazah = Id FROM dbo.Locations WHERE ParentId = @alexandria AND NameAr = N'المنتزه' AND IsActive = 1;
IF @elMontazah IS NULL
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (@alexandria, 'district', N'المنتزه', N'El Montazah', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    SET @elMontazah = SCOPE_IDENTITY();
END

/* الكيلو 210 على الساحل الشمالي، بأكثر من ٥٠٠ متر مطلة على البحر */
UPDATE dbo.Projects SET LocationId = @rasElHekma, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-beach-5-ras-el-hekma' AND LocationId IS NULL;

/* مول مرسيليا لاند عند الكيلو 73 ومول بيتش 3 عند الكيلو 71، الساحل الشمالي */
UPDATE dbo.Projects SET LocationId = @northCoast, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-malls-north-coast' AND LocationId IS NULL;

/* لا اسم مكان على الصفحة، العنوان الوحيد الكيلو 75 على طريق الإسكندرية - مطروح، وهو طريق الساحل */
UPDATE dbo.Projects SET LocationId = @northCoast, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-bouquet' AND LocationId IS NULL;

/* في قلب العلمين، والكيلو 107 على طريق الإسكندرية - مطروح */
UPDATE dbo.Projects SET LocationId = @elAlamein, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-land-el-alamein' AND LocationId IS NULL;

/* خليج سيدي عبد الرحمن، 124.5 كم غرب الإسكندرية و24 كم غرب العلمين */
UPDATE dbo.Projects SET LocationId = @sidiAbdElRahman, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-beach-4-sidi-abd-el-rahman' AND LocationId IS NULL;

/* تقاطع شارع مصطفى كامل مع الطريق الدولي الساحلي، الإسكندرية */
UPDATE dbo.Projects SET LocationId = @alexandria, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'hayat-marseilia' AND LocationId IS NULL;

/* شارع الملك بجوار قصر وحدائق المنتزه، الإسكندرية */
UPDATE dbo.Projects SET LocationId = @elMontazah, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-florence-el-montazah' AND LocationId IS NULL;

/* المول جوه مشروع مرسيليا فلورنسا المنتزه، على شارع الملك */
UPDATE dbo.Projects SET LocationId = @elMontazah, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'florence-mega-mall' AND LocationId IS NULL;

/* قلب العاصمة الإدارية الجديدة */
UPDATE dbo.Projects SET LocationId = @capital, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'golden-yard' AND LocationId IS NULL;

/* العين السخنة، 140 كم من القاهرة عبر طريق القاهرة - العين السخنة */
UPDATE dbo.Projects SET LocationId = @sokhna, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'bluebay-asia-elsokhna' AND LocationId IS NULL;

/* مرسى مطروح، 290 كم غرب الإسكندرية و429 كم من القاهرة */
UPDATE dbo.Projects SET LocationId = @matrouh, UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-alam-el-roum-resort' AND LocationId IS NULL;
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // No Down: the places are shared reference data and the links are content the office may
            // since have edited. A migration that deletes content is not one this project ships.
        }
    }
}
