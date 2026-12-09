using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddAchievementProjectLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ProjectId",
                table: "Achievements",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Achievements_Project",
                table: "Achievements",
                column: "ProjectId",
                filter: "[ProjectId] IS NOT NULL AND [IsDeleted] = 0");

            migrationBuilder.AddForeignKey(
                name: "FK_Achievements_Projects",
                table: "Achievements",
                column: "ProjectId",
                principalTable: "Projects",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Achievements_Projects",
                table: "Achievements");

            migrationBuilder.DropIndex(
                name: "IX_Achievements_Project",
                table: "Achievements");

            migrationBuilder.DropColumn(
                name: "ProjectId",
                table: "Achievements");
        }
    }
}
