using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Data only: no table changes, so the model snapshot is untouched. Five guarded inserts, so a
    /// second run changes nothing and an article the owner edits afterwards is never overwritten.
    /// </summary>
    public partial class NewsArchiveSeed : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
-- The five stories the group published in words, kept as it published them.
--
-- Read on 2026-12-09 from https://marseilia.com/wp-json/wp/v2/posts?lang=ar and from the pages
-- themselves. Their news section is mostly photographs: of the seventeen stories it lists, twelve
-- carry no prose at all, and four more carry only gallery file names, a shortcode placeholder or an
-- Instagram caption. Those twelve are not here, because a story with no words of its own cannot be
-- republished as one.
--
-- Nothing is rewritten. The body is the group's text, paragraph for paragraph, and the date is the
-- date it published on, not the date this row was written. One of the five begins mid-sentence on
-- their own page, beginning في الساحل الشمالي وحققت مبيعات; it is kept that way rather than
-- repaired.
-- SourceUrl is their page for the story, so every sentence can be checked against where it came
-- from, and VerificationStatus is Confirmed because the source is the group itself.
--
-- The slug comes from the story's own title, not from their address for it: their
-- /contribution-to-decision-makers-conference/ page carries the portfolio story, and their
-- ...-conference-2/ page carries the conference. A slug that named the wrong story would be a
-- permanent public address for it, so the portfolio story is marseilia-owns-the-largest-projects-
-- portfolio and the conference keeps the plain conference slug.
--
-- Guarded on the slug, so a second run inserts nothing, and nothing is ever deleted or updated: an
-- article the owner edits in the dashboard keeps his edit.
INSERT INTO dbo.NewsArticles (Slug, TitleAr, TitleEn, ExcerptAr, BodyAr, HeroImageUrl, SourceUrl, PublishedAtUtc, IsPublished, SortOrder, VerificationStatus, LastVerifiedAtUtc, IsDeleted, CreatedAtUtc, UpdatedAtUtc)
SELECT v.Slug, v.TitleAr, NULL, v.ExcerptAr, v.BodyAr, NULL, v.SourceUrl, CAST(v.PublishedAt AS datetimeoffset), 1, v.SortOrder, N'Confirmed', CAST('2026-12-09T00:00:00+02:00' AS datetimeoffset), 0, SYSUTCDATETIME(), SYSUTCDATETIME()
  FROM (VALUES
        (N'marseilia-beach-5-investment-leap', N'طفرة استثمارية في مرسيليا بيتش 5', N'أشار شريف حليوة إلى زيادة ملحوظة في القيمة الاستثمارية لمنتجع مرسيليا بيتش 5. ووفقاً للتقارير المتعلقة باتفاقية الدولة لتطوير رأس الحكمة، يبرز المشروع كوجهة استثمارية رئيسية في المنطقة.', N'أشار شريف حليوة إلى زيادة ملحوظة في القيمة الاستثمارية لمنتجع مرسيليا بيتش 5. ووفقاً للتقارير المتعلقة باتفاقية الدولة لتطوير رأس الحكمة، يبرز المشروع كوجهة استثمارية رئيسية في المنطقة.', N'https://marseilia.com/ar/marseilia-beach-5-investment-leap/', '2024-11-10T11:28:13+02:00', CAST('2024-11-10T11:28:13+02:00' AS datetimeoffset), 0),
        (N'najm-marseilia-event-2024', N'فعالية نجم مارسيليا 2024', N'في احتفال بهيج بموظفينا المخلصين والموهوبين، تُعرب مجموعة مارسيليا عن تقديرها وتكريمها لالتزامهم الراسخ ومساهماتهم المتميزة. تعكس هذه المناسبة الخاصة التزامنا بتقدير العمل الجاد والتفاني الذي يقدمه كل فرد من أفراد عائلة مارسيليا.', N'في احتفال بهيج بموظفينا المخلصين والموهوبين، تُعرب مجموعة مارسيليا عن تقديرها وتكريمها لالتزامهم الراسخ ومساهماتهم المتميزة. تعكس هذه المناسبة الخاصة التزامنا بتقدير العمل الجاد والتفاني الذي يقدمه كل فرد من أفراد عائلة مارسيليا.' + CHAR(10) + CHAR(10) + N'سواء من خلال المشاريع المبتكرة، أو الجهود التعاونية، أو الخدمة الاستثنائية، يلعب موظفونا دورًا محوريًا في قصة نجاح مجموعة مارسيليا. يعد هذا الاحتفال دليلًا على تقديرنا لجهودهم المستمرة وتعبيرًا عن الامتنان للإنجازات الجماعية التي تشكل المستقبل المشرق لمجموعة مارسيليا.', N'https://marseilia.com/ar/najm-marseilia-event-2024/', '2024-11-10T11:32:48+02:00', CAST('2024-11-10T11:32:48+02:00' AS datetimeoffset), 1),
        (N'marseilia-group-shines-on-the-global-stage', N'مجموعة مرسيليا تتألق على الساحة العالمية', N'تواصل مجموعة مرسيليا إحداث صدىً واسعًا في قطاع التطوير العقاري، من خلال مشاركتها في معرض الأهرام العقاري في أبوظبي، حيث نستعرض مشاريعنا العقارية المبتكرة على منصة دولية. ويعكس هذا الحضور التزامنا بالتميّز وتعزيز حضورنا العالمي الاستراتيجي.', N'تواصل مجموعة مرسيليا إحداث صدىً واسعًا في قطاع التطوير العقاري، من خلال مشاركتها في معرض الأهرام العقاري في أبوظبي، حيث نستعرض مشاريعنا العقارية المبتكرة على منصة دولية. ويعكس هذا الحضور التزامنا بالتميّز وتعزيز حضورنا العالمي الاستراتيجي.', N'https://marseilia.com/ar/marseilia-group-shines-on-the-global-stage/', '2024-11-10T11:39:45+02:00', CAST('2024-11-10T11:39:45+02:00' AS datetimeoffset), 2),
        (N'marseilia-owns-the-largest-projects-portfolio', N'مارسيليا تمتلك أكبر محفظة مشاريع', N'في الساحل الشمالي وحققت مبيعات بقيمة 2 مليار جنيه مصري من مشروع مارسيليا بيتش 5.', N'في الساحل الشمالي وحققت مبيعات بقيمة 2 مليار جنيه مصري من مشروع مارسيليا بيتش 5.', N'https://marseilia.com/ar/contribution-to-decision-makers-conference/', '2024-12-01T03:15:50+02:00', CAST('2024-12-01T03:15:50+02:00' AS datetimeoffset), 3),
        (N'contribution-to-decision-makers-conference', N'مساهمة في مؤتمر صانعي القرار', N'شاركت مجموعة مارسيليا بنشاط في مؤتمر صانعي القرار لقطاع العقارات، مقدمةً رؤى قيمة لصياغة مستقبل القطاع.', N'شاركت مجموعة مارسيليا بنشاط في مؤتمر صانعي القرار لقطاع العقارات، مقدمةً رؤى قيمة لصياغة مستقبل القطاع.', N'https://marseilia.com/ar/contribution-to-decision-makers-conference-2/', '2024-12-01T03:38:41+02:00', CAST('2024-12-01T03:38:41+02:00' AS datetimeoffset), 4)
       ) AS v (Slug, TitleAr, ExcerptAr, BodyAr, SourceUrl, PublishedAt, LastVerifiedAtUtc, SortOrder)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.NewsArticles n WHERE n.Slug = v.Slug);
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
