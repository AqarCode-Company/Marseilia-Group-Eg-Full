using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Data only: the Arabic and English description of each of the eleven projects, written from
    /// that project's own page on the group's site. No table changes.
    /// </summary>
    public partial class ProjectDescriptions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"-- Each description below is that project's own page and nothing else.
--
-- Source for every row, in order:
--   marseilia-malls-north-coast            https://marseilia.com/ar/project/marseilia-malls-north-coast/
--   marseilia-land-el-alamein              https://marseilia.com/ar/project/marseilia-land-el-alamein/
--   marseilia-florence-el-montazah         https://marseilia.com/ar/project/marseilia-florence-el-montazah/
--   bluebay-asia-elsokhna                  https://marseilia.com/ar/project/bluebay-asia-elsokhna/
--   marseilia-alam-el-roum-resort          https://marseilia.com/ar/project/marseilia-alam-el-roum-resort/
--   marseilia-bouquet                      https://marseilia.com/ar/project/marseilia-bouquet/
--   florence-mega-mall                     https://marseilia.com/ar/project/florence-mega-mall/
--   marseilia-beach-4-sidi-abd-el-rahman   https://marseilia.com/ar/project/marseilia-beach-4-sidi-abd-el-rahman/
--   golden-yard                            https://marseilia.com/ar/project/golden-yard/
--   hayat-marseilia                        https://marseilia.com/ar/project/hayat-marseilia/
--   marseilia-beach-5-ras-el-hekma         https://marseilia.com/ar/project/marseilia-beach-5-ras-el-hekma/
--
-- The English column is the same site's own English page for the project, at
-- https://marseilia.com/project/<slug>/ , trimmed to what describes the project. Two things were
-- changed on purpose and docs/project-descriptions.md records them: obvious typos in the group's
-- English were corrected, and one payment-plan sentence on Hayat Marseilia was left out because a
-- payment plan is a commercial claim this office cannot stand behind.
--
-- Nothing here states a price, a unit area, a bedroom count or a delivery date, because no page
-- does. Only the two pages that name villas and chalets (BlueBay, Land El Alamein) mention a unit
-- kind, and they do it in their own words.
--
-- Guarded on the slug and on both columns being empty, so a second run changes nothing and a
-- description the office writes in the dashboard is never overwritten.

UPDATE dbo.Projects SET
    DescriptionAr = N'مولات مرسيليا في الساحل الشمالي: مول عند الكيلو 73 على واجهة مرسيليا بيتش 2 يخدم أكثر من 881 أسرة ساكنة فيه، ومول مرسيليا بيتش 3 عند الكيلو 71 أمام مرسيليا بيتش 3 ويخدم أكثر من 706 أسرة، والمولان فيهما محلات تجارية وكافيهات ومطاعم وأمن وحراسة.',
    DescriptionEn = N'The Marseilia malls serve the group''s own resorts on the North Coast: one on the Marseilia Beach 2 frontage at the 73rd km, offering its commercial and entertainment services to more than 881 families living there, and Marseilia Beach 3 Mall at the 71st km, directly in front of Marseilia Beach 3, with shops, restaurants, cafes and entertainment facilities serving nearly 706 families and the visitors of the North Coast.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-malls-north-coast' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'مرسيليا لاند العلمين على مساحة 159,600 متر مربع في قلب العلمين عند الكيلو 107 على طريق الإسكندرية – مطروح، والمساحات الخضراء حوالي 80% من إجمالي المساحة. فيه فلل وشاليهات بتصميمات عصرية، وخدماته: مول تجاري، موتيل، أكوا بارك، بحيرة صناعية، نافورة راقصة، حمامات سباحة، منطقة رياضية، مساحات خضراء، ومنطقة ألعاب أطفال.',
    DescriptionEn = N'Marseilia Land El Alamein is held on 159,600 square metres at 107 km on the Alexandria-Matrouh Road, in the heart of El Alamein, a city known for its Pharaonic, Greek and Roman monuments. Green spaces occupy about 80% of the total area, and the project is built as modern, uniquely designed villas and chalets.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-land-el-alamein' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'مرسيليا فلورانس المنتزه في شارع الملك بالإسكندرية، جنب قصر وحدائق المنتزه وعلى 3 دقائق من الكورنيش والشاطئ، وقريب من شاطئ المعمورة وفندق شيراتون المنتزه. فيه مول تجاري وهايبر ماركت وسينمات وفندق ومسجد وحمامات سباحة وصيدلية ومركز طبي وقاعة احتفالات ومؤتمرات.',
    DescriptionEn = N'Marseilia Florence El Montazah is inspired by the architectural designs of Florence and offers a residence next to the Montazah Royal Palace and its gardens. It sits in Alexandria on El Malek Street, close to the Corniche and three minutes from the beach, and near Mamoura Touristic Beach and Sheraton El Montazah Hotel.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-florence-el-montazah' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'منتجع بلو باي آسيا في العين السخنة، أول منتجع بطابع آسيوي هناك، على مساحة 58 فداناً على شاطئ البحر الأحمر، على بعد 140 كم من القاهرة عبر طريق القاهرة – العين السخنة، أي حوالي ساعتين بالسيارة. فيه فيلات وشاليهات بتصميمات بروح آسيوية، وخدماته: إطلالة مباشرة على البحر، أكوا بارك، بحيرة صناعية، شلالات مياه، مغامرات في الغابة، نادي صحي، مركز تسوق، خدمات فندقية، كافيهات ومطاعم، ومنطقة ألعاب أطفال.',
    DescriptionEn = N'BlueBay-Asia is the first Asian resort in El Ain El Sokhna, with villas and chalets designed to reflect the Asian spirit. The project spans about 58 acres on the Red Sea, 140 km from Cairo on the Cairo-El Ain El Sokhna Road, a two-hour drive through the mountains that line the road.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'bluebay-asia-elsokhna' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'منتجع مرسيليا علم الروم في مرسى مطروح، على بعد 290 كم غرب الإسكندرية و429 كم من القاهرة، على شاطئ بمياه فيروزية ورمال بيضاء. الخدمات: شاطئ خاص، حمامات سباحة، شقق فندقية، خدمات فندقية، كافيهات ومطاعم، مسجد، مساحات خضراء، منطقة ألعاب أطفال، أمن وحراسة، وخدمات صيانة.',
    DescriptionEn = N'Marseilia Alam El Roum Resort sits in Marsa Matrouh, 290 km west of Alexandria and 429 km from Cairo, on calm turquoise water and soft white sand, an ideal setting for relaxation and recreation.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-alam-el-roum-resort' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'مرسيليا بوكيه عند الكيلو 75 على طريق الإسكندرية – مطروح بالساحل الشمالي، بإطلالة مباشرة على البحر. الخدمات: حمامات سباحة، سوبر ماركت، كافيتيريا، مساحات خضراء، ومنطقة ألعاب أطفال.',
    DescriptionEn = N'As the golden sunrays grace the meeting point of sea and soft white sand, the scene resembles an exquisite bouquet. Marseilia Bouquet is located at 75 km on the Alexandria-Matrouh Road along the North Coast, chosen to offer a blend of elegance and luxury with delightful weather, with a view over the sea, white sands and greenery.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-bouquet' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'فلورانس ميجا مول مركز تجاري في قلب الإسكندرية، جوه مشروع مرسيليا فلورنسا المنتزه وعلى شارع الملك جنب قصر المنتزه وشاطئه. فيه هايبر ماركت ومنطقة مطاعم وكافيهات وسينما وفندق ومحلات تجارية ومنطقة ألعاب أطفال.',
    DescriptionEn = N'Florence Mega Mall is the latest commercial centre in Alexandria and one of the projects established by Marseilia Group, known for its exclusive upscale projects in entertainment and services. Inside you find a unique decorative design and architectural spaces, a huge hypermarket, a spacious food court, a gym and spa, restaurants, a garage and fashion stores with well-recognised brand names. The mall sits within Marseilia Florence El Montazah in the heart of Alexandria, near Montazah Palace and beach, with a view along El Malek Street, named in honour of King Farouk, and close to the Academy of Sciences and the Faculty of Islamic Studies.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'florence-mega-mall' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'مرسيليا بيتش 4 في خليج سيدي عبد الرحمن على مساحة 140 فداناً، على بعد 124.5 كم غرب الإسكندرية و24 كم غرب العلمين على الطريق الساحلي الشمالي، وحوالي 3 ساعات ونصف بالسيارة من القاهرة، وقريب من مطاري برج العرب والعلمين. الخدمات: حمامات سباحة، شاطئ خاص، حاجز أمواج، مسجد، مركز تسوق، شقق فندقية، كافيهات ومطاعم، منطقة رياضية، أمن وحراسة، وخدمات صيانة.',
    DescriptionEn = N'Marseilia Beach 4 spans 140 acres in Sidi Abd El Rahman Bay, about 124.5 km west of Alexandria and 24 km west of El Alamein along the Alexandria North Coast road, a 3.5-hour drive from Cairo. It is accessible from Borg El Arab and El Alamein airports and attracts visitors from Europe and the Middle East. Preserving the pristine beauty of the area was the challenge: modern construction was balanced with harmony with the natural surroundings.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-beach-4-sidi-abd-el-rahman' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'جولدن يارد من مشروعات مجموعة مرسيليا في قلب العاصمة الإدارية الجديدة. الخدمات اللي منشورة على صفحة المشروع: حمامات سباحة، نادي رياضي، مركز تسوق، مساحات خضراء، تراك للجري، حديقة للعائلة، منطقة ألعاب للأطفال، وشاطئ خاص.',
    DescriptionEn = N'Golden Yard is the first project where all the power elements unite: a real estate developer with many years of experience and cooperation with the most prestigious and trustworthy companies in the Egyptian market, a unique design approved by the most significant names in the real estate and engineering field, and a strategic location that combines all life aspects. All these elements contributed to the success of this special and unique project that will make you feel as if you are holding gold in your hands.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'golden-yard' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'حياة مرسيليا أول مدينة رأسية في الإسكندرية، على تقاطع شارع مصطفى كامل مع الطريق الدولي الساحلي، ونسبة المباني فيه لا تتعدى ٦٠٪. السكن والنادي والتسوق في نفس المبنى، وخدماته: مسجد، مركز تسوق، فندق، عيادة طبية، جيم وسبا، جراج خاص، مداخل فندقية، أمن وحماية، وخدمات غسيل وتنظيف وتوصيل وتموين وصيانة.',
    DescriptionEn = N'Hayat Marseilia is the first vertical city in Alexandria, established on the area of the new entrance of Alexandria that links it with Tameer Road and two other governorates. Day after day the vitality and importance of this area rises, making a new kind of integrated and comfortable life, with new language schools, new residential compounds and a new social sporting club nearby, all minutes from the sea through 45 Street and its famous tunnel. We chose this place to be the first residential, luxurious, hotelier compound in the area.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'hayat-marseilia' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;

UPDATE dbo.Projects SET
    DescriptionAr = N'مرسيليا بيتش 5 في رأس الحكمة، الكيلو 210 على طريق الإسكندرية – مطروح، على مساحة 140 فداناً وبأكثر من 500 متر مطلة على البحر. الخدمات: حمامات سباحة، نهر هادئ، شاطئ خاص، مسجد، مركز تسوق، فندق عالمي، بيتش كلوب، منطقة رياضية، مساحات خضراء، أنظمة أمن وسلامة، خدمات صيانة، ومنطقة ألعاب أطفال.',
    DescriptionEn = N'Marseilia Beach 5 offers a one-of-a-kind experience at Ras El Hekma: white sand, crystal-clear water and a full array of activities and facilities. The 500-metre beachfront project sits at 210 km on the Alexandria-Matrouh Road and is built on 140 acres in the heart of the Mediterranean.',
    UpdatedAtUtc = SYSUTCDATETIME()
 WHERE Slug = N'marseilia-beach-5-ras-el-hekma' AND DescriptionAr IS NULL AND DescriptionEn IS NULL;
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // No Down: these are descriptions the office may since have edited in the dashboard.
        }
    }
}
