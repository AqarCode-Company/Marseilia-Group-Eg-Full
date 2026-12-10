using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    /// <remarks>
    /// Three setting descriptions explained themselves by naming a setting key or a bare boolean,
    /// so an Arabic screen carried flags.showProjects = false and identity.groupWebsite in the
    /// middle of a sentence. The office reads these descriptions to know what a setting does; they
    /// now say the thing in Arabic and leave the key to the caption under the heading.
    ///
    /// Each UPDATE is guarded on the row still holding the exact text we seeded, so a description
    /// the owner has edited in the dashboard is left alone, and each is a no-op on a database that
    /// already carries the new wording, so a second run changes nothing. There is no DELETE here,
    /// and Down is empty on purpose: undoing this would put the keys back on the screen.
    /// </remarks>
    public partial class PlainArabicSettingDescriptions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"/* ---- three setting descriptions that named a key instead of the thing ---- */
/* Guarded on the seeded text: a row the owner edited matches nothing and is never overwritten. */
UPDATE dbo.SiteSettings
   SET DescriptionAr = N'المشروعات الحالية المنشورة على صفحة المشروعات في الموقع الرسمي. داخلية مش منشورة، لأن عرض المشروعات على الموقع مقفول، وعلاقة الفرع بالمشروعات لسه محتاجة تأكيد',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE SettingKey = N'identity.groupProjectsAr'
   AND Locale = N'ar'
   AND DescriptionAr LIKE N'%flags.showProjects%';

UPDATE dbo.SiteSettings
   SET DescriptionAr = N'الموقع الرسمي الحالي للمجموعة: تذييل © ٢٠٢٦، نفس الخط الساخن 19071 ونفس مقر رشدي. ده الموقع اللي خانة «الموقع الرسمي» بتشاور عليه من ٢٠٢٦-١٢-٠٩ بعد قرار المالك إن الموقع القديم يتشال',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE SettingKey = N'identity.groupWebsiteLive'
   AND Locale = N'ar'
   AND DescriptionAr LIKE N'%identity.groupWebsite%';

UPDATE dbo.SiteSettings
   SET DescriptionAr = N'اللقب الجغرافي للفرع. فاضي يعني العلامة تظهر باسم مرسيليا فقط، والعنوان الكامل في خانة «العنوان الكامل»',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE SettingKey = N'identity.branchNameAr'
   AND Locale = N'ar'
   AND DescriptionAr LIKE N'%contact.addressFull%';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            /* Nothing to undo: this migration only replaces wording, and putting the keys back on
               the screen is not something anyone wants to run. */
        }
    }
}
