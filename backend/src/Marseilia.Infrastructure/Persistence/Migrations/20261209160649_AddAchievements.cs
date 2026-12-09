using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddAchievements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Achievements",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Slug = table.Column<string>(type: "varchar(180)", nullable: false),
                    NameAr = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    NameEn = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Kind = table.Column<int>(type: "int", nullable: false),
                    LocationLineAr = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    DescriptionAr = table.Column<string>(type: "nvarchar(600)", maxLength: 600, nullable: true),
                    SourceUrl = table.Column<string>(type: "nvarchar(600)", maxLength: 600, nullable: true),
                    ImageUrl = table.Column<string>(type: "nvarchar(600)", maxLength: 600, nullable: true),
                    ImageRightsNote = table.Column<string>(type: "nvarchar(600)", maxLength: 600, nullable: true),
                    SortOrder = table.Column<short>(type: "smallint", nullable: false, defaultValue: (short)0),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    VerificationStatus = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    LastVerifiedAtUtc = table.Column<DateTime>(type: "datetime2(3)", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2(3)", nullable: false, defaultValueSql: "SYSUTCDATETIME()"),
                    CreatedByUserId = table.Column<int>(type: "int", nullable: true),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2(3)", nullable: false, defaultValueSql: "SYSUTCDATETIME()"),
                    UpdatedByUserId = table.Column<int>(type: "int", nullable: true),
                    IsDeleted = table.Column<bool>(type: "bit", nullable: false),
                    DeletedAtUtc = table.Column<DateTime>(type: "datetime2(3)", nullable: true),
                    DeletedByUserId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Achievements", x => x.Id);
                    table.CheckConstraint("CK_Achievements_ImageRights", "[ImageUrl] IS NULL OR [ImageRightsNote] IS NOT NULL");
                    table.CheckConstraint("CK_Achievements_Kind", "[Kind] IN (0,1,2,3)");
                    table.CheckConstraint("CK_Achievements_Verif", "[VerificationStatus] IN ('Confirmed','Probable','Unverified')");
                });

            migrationBuilder.CreateIndex(
                name: "IX_Achievements_SortOrder",
                table: "Achievements",
                column: "SortOrder");

            migrationBuilder.CreateIndex(
                name: "UQ_Achievements_Slug",
                table: "Achievements",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Achievements");
        }
    }
}
