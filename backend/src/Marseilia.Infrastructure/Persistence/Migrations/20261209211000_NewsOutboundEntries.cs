using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Data only: no table changes, so the model snapshot is untouched. Five guarded inserts for the
    /// stories the group published without prose, so a second run changes nothing.
    /// </summary>
    public partial class NewsOutboundEntries : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
-- The stories the group published without words of its own: photographs, a gallery, a sponsorship
-- line. Five entries after removing its own duplicates - the New Capital Expo story exists five
-- times on its site under five titles, and Beach 5 twice.
--
-- These are outbound entries. There is no body and no excerpt, because there is no text of theirs
-- to carry, and nothing here is written by us: the entry holds the title it published, the date it
-- published, and the address of its page. The site shows them as entries that lead to the group's
-- site, not as articles to read here.
--
-- Guarded on the slug, so a second run inserts nothing; nothing is updated or deleted.
INSERT INTO dbo.NewsArticles (Slug, TitleAr, TitleEn, ExcerptAr, BodyAr, HeroImageUrl, SourceUrl, PublishedAtUtc, IsPublished, SortOrder, VerificationStatus, LastVerifiedAtUtc, IsDeleted, CreatedAtUtc, UpdatedAtUtc)
SELECT v.Slug, v.TitleAr, NULL, NULL, NULL, NULL, v.SourceUrl, CAST(v.PublishedAt AS datetimeoffset), 1, v.SortOrder, N'Confirmed', CAST('2026-12-09T00:00:00+02:00' AS datetimeoffset), 0, SYSUTCDATETIME(), SYSUTCDATETIME()
  FROM (VALUES
        (N'marseilia-group-participation-in-the-new-capital-expo', N'مشاركة مجموعة مرسيليا في معرض نيو كابيتال إكسبو', N'https://marseilia.com/ar/marseilia-group-participation-in-the-new-capital-expo/', '2024-12-02T14:06:33+02:00', 0),
        (N'marseilia-group-participation-in-a-real-estate-exhibition-in-the-arab-united-emirates', N'مشاركة مجموعة مارسيليا في معرض عقاري بالإمارات العربية المتحدة', N'https://marseilia.com/ar/marseilia-group-participation-in-a-real-estate-exhibition-in-the-arab-united-emirates/', '2024-12-16T12:33:06+02:00', 1),
        (N'marseilia-beach-5-ras-el-hekma', N'مرسيليا بيتش 5 رأس الحكمة', N'https://marseilia.com/ar/%d9%85%d8%b1%d8%b3%d9%8a%d9%84%d9%8a%d8%a7-%d8%a8%d9%8a%d8%aa%d8%b4-5-%d8%b1%d8%a3%d8%b3-%d8%a7%d9%84%d8%ad%d9%83%d9%85%d8%a9/', '2024-12-14T13:35:28+02:00', 2),
        (N'marseilia-group-sponsors-akhbar-elyom-the-sixth-economic-conference', N'مجموعة مارسيليا ترعى مؤتمر Akhbar Elyom الاقتصادي السادس', N'https://marseilia.com/ar/marseilia-group-sponsors-akhbar-elyom-the-sixth-economic-conference/', '2024-12-06T13:19:12+02:00', 3),
        (N'golden-yard', N'جولدن يارد', N'https://marseilia.com/ar/%d8%ac%d9%88%d9%84%d8%af%d9%86-%d9%8a%d8%a7%d8%b1%d8%af/', '2024-12-16T12:35:47+02:00', 4)
       ) AS v (Slug, TitleAr, SourceUrl, PublishedAt, SortOrder)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.NewsArticles n WHERE n.Slug = v.Slug);
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // No Down: removing these rows would delete content the owner may since have edited.
        }
    }
}
