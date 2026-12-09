using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddBranches : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<DateTime>(
                name: "UpdatedAtUtc",
                table: "SiteSettings",
                type: "datetime2(3)",
                nullable: false,
                defaultValueSql: "SYSUTCDATETIME()",
                oldClrType: typeof(DateTime),
                oldType: "datetime2(3)");

            migrationBuilder.CreateTable(
                name: "Branches",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Slug = table.Column<string>(type: "varchar(60)", nullable: false),
                    Kind = table.Column<string>(type: "varchar(16)", nullable: false, defaultValue: "corporate"),
                    NameAr = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    NameEn = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    AddressAr = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    AddressEn = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    Phone = table.Column<string>(type: "varchar(30)", nullable: true),
                    PhoneAlt = table.Column<string>(type: "varchar(30)", nullable: true),
                    PhoneAlt2 = table.Column<string>(type: "varchar(30)", nullable: true),
                    Fax = table.Column<string>(type: "varchar(30)", nullable: true),
                    Mobile = table.Column<string>(type: "varchar(30)", nullable: true),
                    Latitude = table.Column<decimal>(type: "decimal(9,6)", precision: 14, scale: 2, nullable: true),
                    Longitude = table.Column<decimal>(type: "decimal(9,6)", precision: 14, scale: 2, nullable: true),
                    SourceUrl = table.Column<string>(type: "varchar(400)", nullable: true),
                    LastVerifiedAtUtc = table.Column<DateTime>(type: "datetime2(3)", nullable: true),
                    VerificationStatus = table.Column<string>(type: "varchar(16)", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2(3)", nullable: false, defaultValueSql: "SYSUTCDATETIME()"),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2(3)", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Branches", x => x.Id);
                    table.CheckConstraint("CK_Branches_Kind", "[Kind] IN ('corporate','own_office')");
                    table.CheckConstraint("CK_Branches_LatLng", "([Latitude] IS NULL AND [Longitude] IS NULL) OR ([Latitude] IS NOT NULL AND [Longitude] IS NOT NULL)");
                    table.CheckConstraint("CK_Branches_Verif", "[VerificationStatus] IN ('Confirmed','Probable','Unverified','NotPublished')");
                });

            migrationBuilder.CreateIndex(
                name: "UQ_Branches_Slug",
                table: "Branches",
                column: "Slug",
                unique: true);

            migrationBuilder.Sql(@"
/* The five offices the group publishes on its own contact page
   (https://marseilia.com/ar/contact-us/, read 2026-12-09). Only what that page publishes is
   stored: Jeddah has map coordinates and no street address and no telephone, so those columns
   stay null rather than being filled with something plausible. The office this site belongs to is
   deliberately not one of these rows: it is not one of the group's five, its details live in the
   contact.* settings, and the contact page labels it with identity.marseiliaRelation.

   Guarded per slug, so a row the owner has edited in the dashboard is never replaced. */
INSERT INTO dbo.Branches (Slug, Kind, NameAr, NameEn, AddressAr, AddressEn, Phone, PhoneAlt, PhoneAlt2, Fax, Mobile, Latitude, Longitude, SourceUrl, LastVerifiedAtUtc, VerificationStatus, SortOrder, IsPublished, CreatedAtUtc, UpdatedAtUtc)
SELECT v.Slug, N'corporate', v.NameAr, v.NameEn, v.AddressAr, v.AddressEn, v.Phone, v.PhoneAlt, v.PhoneAlt2, v.Fax, v.Mobile, v.Latitude, v.Longitude,
       N'https://marseilia.com/ar/contact-us/', SYSUTCDATETIME(), N'Confirmed', v.SortOrder, 1, SYSUTCDATETIME(), SYSUTCDATETIME()
  FROM (VALUES
        ('alexandria', N'الإسكندرية (الفرع الرئيسي)', N'Alexandria (head office)', N'17 شارع سوريا، فوق البنك التجاري الدولي (CIB)، رشدي، الإسكندرية', N'17 Syria St, above the Commercial International Bank (CIB), Rushdy, Alexandria', N'03 5414202', N'03 5414203', N'03 5414204', N'03 5414205', N'01001772467', NULL, NULL, 10),
        ('nasr-city', N'مصر الجديدة', N'Heliopolis', N'154 شارع العروبة، مصر الجديدة', N'154 El Oroba St, Heliopolis', N'02 24199213', N'02 24199215', NULL, NULL, N'01000074712', NULL, NULL, 20),
        ('sheikh-zayed', N'الشيخ زايد', N'Sheikh Zayed', N'طريق وصلة دهشور، بيفرلي هيلز، ذا ستريب مول، متجر رقم F11', N'Dahshour link road, Beverly Hills, The Strip mall, unit F11', N'02 38863820', N'02 38863821', NULL, NULL, N'01061111137', NULL, NULL, 30),
        ('tagamoa', N'التجمع', N'Tagamoa', N'76 شارع جامع الدول العربية، فوق المصرف المتحد', N'76 Gamea El Dol El Arabeya St, above the United Bank', N'02 33365102', N'02 33352198', NULL, NULL, N'01002590278', NULL, NULL, 40),
        ('jeddah', N'المملكة العربية السعودية - جدة', N'Saudi Arabia - Jeddah', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 21.521561, 39.156177, 50)
       ) AS v (Slug, NameAr, NameEn, AddressAr, AddressEn, Phone, PhoneAlt, PhoneAlt2, Fax, Mobile, Latitude, Longitude, SortOrder)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.Branches b WHERE b.Slug = v.Slug);
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Branches");

            migrationBuilder.AlterColumn<DateTime>(
                name: "UpdatedAtUtc",
                table: "SiteSettings",
                type: "datetime2(3)",
                nullable: false,
                oldClrType: typeof(DateTime),
                oldType: "datetime2(3)",
                oldDefaultValueSql: "SYSUTCDATETIME()");
        }
    }
}
