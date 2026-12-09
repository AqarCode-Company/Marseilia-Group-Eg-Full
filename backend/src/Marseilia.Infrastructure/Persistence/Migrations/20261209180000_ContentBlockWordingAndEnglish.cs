using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Marseilia.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    /// <remarks>
    /// The wording corrections and the English content rows that the seed file gained on
    /// 2026-12-09. A database that was created by the migrations already ran AddSchemaObjects, so
    /// editing sql/seed/001_schema_objects.sql alone never reached it; this migration carries the
    /// same statements so the migration path, the --sql path and a fresh database end up agreeing.
    ///
    /// Every statement is guarded: the INSERTs only fire where that key and language has no row,
    /// and the UPDATEs only fire where the row still holds the exact text we seeded, so a row the
    /// owner has edited in the dashboard is left alone. There is no DELETE in this migration, and
    /// its Down is empty on purpose: undoing it would mean removing the owner's rows.
    /// </remarks>
    public partial class ContentBlockWordingAndEnglish : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"/* ---- the same statements the seed file carries, applied to a database that already exists ---- */
/* Guarded twice over: an INSERT only fires when that key and language has no row at all, and an
   UPDATE only fires when the row still holds the exact text we seeded. A row the owner has edited
   in the dashboard matches neither, so it is never overwritten. Nothing here deletes anything. */
/* ---- wording audit, read 2026-12-09 ---- */
/* Sources: https://marseilia.com/ar/about, https://marseilia.com/ar/, https://marseiliagp.com/
   and https://marseilia.com/ar/services.

   Verbatim from the group's own pages: the vision, the mission and the «why Marseilia» items from
   marseilia.com/ar/about, the twenty-years paragraph from the same page, and the sentence about the
   group being Egyptian joint-stock companies working in real-estate investment, general contracting,
   tourism investment and hotel and restaurant management from the group's own Arabic home page,
   marseiliagp.com/ar/ (section «عن الشركة»). Those are the group's words about the group, so they
   stay as written; the only change made to any of them is the standard spelling of «الاستثمار» in
   the sentence from marseiliagp.com, whose page writes it «الأستثمار».

   Ours, and marked as ours: the home hero line, the contact note, and the three service cards
   below. The group's own services page is an untouched theme placeholder (Web Design, Graphic
   Design, Content Creation), so there is no group wording for what the branch offers; the cards
   therefore only say what this site actually does (a listing with a reference code and a written
   price, filters, a request form) and carry Unverified, because nobody at the group has confirmed
   them. The fourth card, property management, is gone: nothing on either site supports it, and it
   is not this patch's place to invent a service. If the office does manage property, the owner
   adds it from the dashboard in one minute.

   Row status is one value per row, so a row that mixes the group's text with ours carries the
   lower of the two: Probable means the facts are the group's and the wording is theirs. */

/* The twenty-years paragraph was our paraphrase of the group's sentence. Replace it with the
   sentence itself, guarded so a row the owner has since edited is left alone. */
IF EXISTS (SELECT 1 FROM dbo.ContentBlocks
            WHERE BlockKey = N'about.intro' AND Locale = N'ar' AND BodyHtml LIKE N'%من أكتر من عشرين سنة%')
    UPDATE dbo.ContentBlocks
       SET BodyHtml    = REPLACE(BodyHtml,
               N'<p>مرسيليا جروب شغالة في الاستثمار والتطوير العقاري من أكتر من عشرين سنة، وطورت أكتر من ٢٠ مشروع سياحي وسكني ومدن متكاملة في الساحل الشمالي ومطروح والإسكندرية والعين السخنة، ومشروعاتها فيها أكتر من عشرة آلاف أسرة. شعار المجموعة على موقعها الرسمي «نشيد لنبني حياة»، ومرسيليا للاستثمار العقاري شركة مساهمة مصرية.</p>',
               N'<p>على مدار أكثر من عشرين عاماً في مجال الاستثمار والتطوير العقاري طورت فيها مرسيليا أكثر من ٢٠ مشروع سياحي وسكني ومدن متكاملة في شتى ربوع جمهورية مصر العربية، واحتضنت مشروعاتها أكثر من عشرة الآف أسرة بالساحل الشمالي ومطروح والإسكندرية والعين السخنة.</p><p>فنحن مجموعة شركات مرسيليا «نشيد لنبني حياة».</p>'),
           UpdatedAtUtc = SYSUTCDATETIME()
     WHERE BlockKey = N'about.intro' AND Locale = N'ar';

/* The group's own sentence about what its companies do, from the Arabic home page of the group's
   site (marseiliagp.com/ar/, section «عن الشركة», read 2026-12-09). This is the wording that carries
   the joint-stock legal form and general contracting, so it comes from the group rather than from
   us: the version we had was a tidied paraphrase of it. Guarded, so a row the owner has edited is
   left alone. */
IF EXISTS (SELECT 1 FROM dbo.ContentBlocks
            WHERE BlockKey = N'services.intro' AND Locale = N'ar' AND BodyHtml LIKE N'%مجموعة من الشركات المساهمة المصرية تعمل%')
    UPDATE dbo.ContentBlocks
       SET BodyHtml    = REPLACE(BodyHtml,
               N'<p><strong>مجالات عمل المجموعة:</strong> مجموعة من الشركات المساهمة المصرية تعمل في مجال الاستثمار العقاري والمقاولات العامة والاستثمار السياحي وإدارة الفنادق والمطاعم وغيرها من المجالات.</p>',
               N'<p><strong>مجالات عمل المجموعة:</strong> مجموعة من الشركات المساهمة المصرية التي تعمل في مجال الاستثمار العقاري والمقاولات العامة والاستثمار السياحي وإدارة الفنادق والمطاعم وغيرها من المجالات.</p>'),
           UpdatedAtUtc = SYSUTCDATETIME()
     WHERE BlockKey = N'services.intro' AND Locale = N'ar';

/* ---- English rows ---- */
/* Translations of the Arabic rows above, not a second source: the facts are the Arabic row's
   facts, so a row whose Arabic is the group's wording is Probable here (our translation of their
   sentence) and a row whose Arabic is ours is Unverified. Every row is guarded on its key and
   language, so an English row the owner edits in the dashboard survives a re-run. */
INSERT INTO dbo.ContentBlocks (BlockKey, Locale, Title, BodyHtml, IsPublished, VerificationStatus, UpdatedAtUtc)
SELECT v.BlockKey, N'en', v.Title, v.BodyHtml, 1, v.Status, SYSUTCDATETIME()
  FROM (VALUES
        (N'about.intro', N'About Marseilia',
         N'<p>Marseilia is the Mahalla al-Kubra branch of Marseilia Group, and our office is on Shukri Al-Qawwatli Street, above the Arab African International Bank. We work in selling and renting flats, villas and shops inside Mahalla al-Kubra.</p><p>The group''s activity is tourist resorts, commercial centres and residential projects, and the branch covers the Mahalla market. Every property on the site has a reference code, and every price is either written down or marked as on request.</p><p>Over more than twenty years in real-estate investment and development, Marseilia has developed more than 20 tourist, residential and integrated-city projects across the Arab Republic of Egypt, and its projects have housed more than ten thousand families on the North Coast, in Marsa Matruh, Alexandria and Ain Sokhna. The group''s slogan on its official site is «نشيد لنبني حياة».</p><p><strong>The group''s vision:</strong> a vision is not a set of drawn plans, but the ability to shape a future that reflects the ambitions of people and communities. At Marseilia Group we follow an approach that brings together creativity, precision and sustainability, to deliver projects that do not only meet today''s needs but set tomorrow''s standards.</p><p><strong>The group''s mission:</strong> we are committed to a complete investment experience, where quality meets speed of delivery and careful planning meets considered design. Our vision goes beyond building, to a way of life that keeps pace with ambition and confirms Egypt''s standing as an advanced model in urban development.</p>', N'Probable'),
        (N'services.intro', N'Our services',
         N'<p>Selling, renting and brokerage inside Mahalla al-Kubra, an initial price estimate, and follow-up from the first viewing to handover.</p><p><strong>The group''s fields of work:</strong> a group of Egyptian joint-stock companies that works in real-estate investment, general contracting, tourism investment, and hotel and restaurant management, among other fields.</p><p><strong>Why Marseilia:</strong></p><ul><li>A trusted address for thousands of clients: we believe in community and always want to lend a hand to you and to others. We are committed to serving our clients.</li><li>A wide range of properties: all project information is presented transparently and clearly.</li><li>Financing facilities: we offer the best discounts and financing facilities in the property market.</li></ul>', N'Probable'),
        (N'group.projects', N'Marseilia Group projects',
         N'<p>The projects Marseilia Group publishes on its official site, with the location and the area as written there. These are the group''s projects, not properties the Mahalla office is offering for sale.</p><h3>Current projects</h3><ul><li><strong>Marseilia Beach 5</strong> - Ras El Hekma, kilometre 210 on the North Coast. The project sits on 140 feddans, with more than 500 metres fronting the sea. Its facilities: swimming pools, a lazy river, a private beach, a mosque, a shopping centre, an international hotel, a beach club, a sports area, security and safety systems, and maintenance services.</li><li><strong>Hayat Marseilia</strong> - Alexandria, at the junction of Mostafa Kamel Street and the coastal international road. The first vertical city, with buildings covering no more than 60%. Its facilities: a mosque, a shopping centre, a hotel, a medical clinic, a gym and spa, a private garage, hotel-style entrances, and laundry, cleaning, delivery, catering and maintenance services.</li><li><strong>Golden Yard</strong> - in the heart of the New Administrative Capital. Its facilities: swimming pools, a sports club, a shopping centre, green areas, a running track, a family garden, and a children''s play area.</li><li><strong>Cascadia</strong> - 124.5 km west of Alexandria.</li><li><strong>Marseilia Beach 5 Shore</strong> - Ras El Hekma, on the Alexandria-Matruh road.</li></ul><h3>Achievements and previous projects</h3><ul><li><strong>Marseilia Beach 4</strong> - Sidi Abdel Rahman bay, 124.5 km west of Alexandria and 24 km west of Alamein, on 140 feddans. Its facilities: swimming pools, a wave breaker, a private beach, a mosque, a shopping centre, hotel apartments, cafes and restaurants, a sports area, and security and guarding.</li><li><strong>Marseilia Bouquet</strong> - kilometre 75 on the Alexandria-Matruh road. Its facilities: swimming pools, a direct sea view, a supermarket, a cafeteria, green areas, and a children''s play area.</li><li><strong>Marseilia Alam El Roum Resort</strong> - Marsa Matruh, 290 km west of Alexandria and 429 km from Cairo. Its facilities: swimming pools, a private beach, hotel apartments, hotel services, cafes and restaurants, an aqua park, a sports area, a mosque, and maintenance services.</li><li><strong>Blue Bay Asia Resort</strong> - Ain Sokhna, 58 feddans, 140 km from Cairo on the Cairo-Ain Sokhna road. Its facilities: a direct sea view, an artificial lake, waterfalls, forest adventures, an aqua park, a health club, a shopping centre, hotel services, cafes and restaurants, and a photography area.</li><li><strong>Florence Mega Mall</strong> - inside the Marseilia Florence El Montazah project in Alexandria, on King Street. It holds: a hypermarket, retail units, a restaurant and cafe area with fine dining, a cinema, and a hotel.</li><li><strong>Marseilia Florence El Montazah</strong> - Alexandria, King Street next to the Montazah palace and gardens, 3 minutes from the corniche. Its facilities: a shopping mall, a hypermarket, cinemas, a hotel, a mosque, swimming pools, a pharmacy and medical centre, an events and conference hall, and security and maintenance services.</li><li><strong>Marseilia Land Alamein</strong> - kilometre 107 on the Alexandria-Matruh road, 159,600 square metres, with green areas at 80% of the area. Its facilities: a shopping mall, a motel, an aqua park, an artificial lake, a dancing fountain, swimming pools, a sports area, and a children''s play area.</li><li><strong>Marseilia malls - North Coast</strong>: Marseilia Land mall at kilometre 73 serves more than 881 families in Marseilia Beach 2, and the Marseilia Beach 3 mall at kilometre 71 serves more than 706 families. They hold retail units, cafes and restaurants, with security and guarding.</li></ul>', N'Probable'),
        (N'group.branches', N'Marseilia Group branches',
         N'<p>The Marseilia Group branches as published on its official site. These are the group''s branches, and the Mahalla al-Kubra office is not one of them.</p><ul><li><strong>Alexandria (head office)</strong>: 17 Syria Street, above the Commercial International Bank (CIB), Rushdy. Telephone 03 5414202 / 03 5414203 / 03 5414204, mobile 01001772467, fax 03 5414205.</li><li><strong>Cairo - Heliopolis</strong>: 154 El Oroba Street. Telephone 02 24199213 / 02 24199215, mobile 01000074712.</li><li><strong>Cairo - Sheikh Zayed</strong>: Dahshour link road, Beverly Hills, The Strip mall, unit F11. Telephone 02 38863820 / 02 38863821, mobile 01061111137.</li><li><strong>Cairo - Tagamoa</strong>: 76 Gamea El Dol El Arabeya Street, above the United Bank. Telephone 02 33365102 / 02 33352198, mobile 01002590278.</li><li><strong>Saudi Arabia - Jeddah</strong>: the location is published on the map at 21.521561, 39.156177, with no address or telephone published.</li></ul><p>The group''s hotline: 19071.</p>', N'Probable'),
        (N'group.companies', N'Marseilia Group companies',
         N'<p>The Marseilia Group companies as defined on the group''s site.</p><ul><li><strong>Marseilia for Real Estate Investment</strong>: an Egyptian joint-stock company, built with a forward-looking view of society''s needs and its growth, and with experience in real-estate investment.</li><li><strong>Marseilia Tours</strong>: your tourism gateway to discover the world, with a range of travel programmes.</li><li><strong>Marseilia Beach for Tourism Investment</strong>: responsible for managing the group''s hotel chain and the hotel operation of clients'' units, and for running tourist villages and resorts.</li><li><strong>Marseilia Asset Management</strong>.</li><li><strong>Ahdaf for Development and Tourism Projects</strong>: long experience in food and beverage.</li><li><strong>Al Bonyan Al Marsous - social responsibility</strong>: a charity of the group.</li><li><strong>Omr Saada City</strong>: a city for the care of people with disabilities, serving them educationally, medically and through rehabilitation.</li><li><strong>Eastern El Montazah Hotel</strong>.</li></ul>', N'Probable'),
        (N'home.hero', N'A property you know, a written price, and a code you can come back to.',
         N'<p>Flats, villas and shops for sale and rent in Mahalla al-Kubra, from the Marseilia branch. Every property has a reference code, and every price is written down or marked as on request.</p>', N'Unverified'),
        (N'contact.note', CAST(NULL AS nvarchar(200)),
         N'<p>A call is faster than the form if you are in a hurry. The office is open Sunday to Thursday, 10 am to 7 pm.</p>', N'Unverified'),
        (N'services.sale', CAST(NULL AS nvarchar(200)),
         N'<h2>Selling a property</h2><p>We list flats, villas and shops for sale in Mahalla al-Kubra. Every property has a reference code, and every price is either written down or marked as on request.</p>', N'Unverified'),
        (N'services.buy', CAST(NULL AS nvarchar(200)),
         N'<h2>Buying a property</h2><p>The filters narrow the list by price, area and number of bedrooms, and if nothing fits you can send a request from the request-property page.</p>', N'Unverified'),
        (N'services.rent', CAST(NULL AS nvarchar(200)),
         N'<h2>Renting</h2><p>Flats and shops for rent in Mahalla al-Kubra, with the same reference code and a price that is written down or marked as on request.</p>', N'Unverified')
       ) AS v (BlockKey, Title, BodyHtml, Status)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.ContentBlocks c WHERE c.BlockKey = v.BlockKey AND c.Locale = N'en');

/* The service cards, in Arabic, so the services page reads them from the dashboard instead of its
   fallback (#20). This is our wording, not the group's: it says only what the site itself does,
   and it carries Unverified because nobody at the group has confirmed it. Property management is
   not seeded at all; nothing on either site supports that service. */
INSERT INTO dbo.ContentBlocks (BlockKey, Locale, Title, BodyHtml, IsPublished, VerificationStatus, UpdatedAtUtc)
SELECT v.BlockKey, N'ar', v.Title, v.BodyHtml, 1, N'Unverified', SYSUTCDATETIME()
  FROM (VALUES
        (N'services.sale', N'بيع عقار',
         N'<h2>بيع عقار</h2><p>بنعرض شقق وفيلات ومحلات للبيع في المحلة الكبرى. كل عقار له كود مرجعي، والسعر إما مكتوب أو مكتوب إنه عند الطلب.</p>'),
        (N'services.buy', N'شراء عقار',
         N'<h2>شراء عقار</h2><p>الفلاتر بتضيّق القايمة بالسعر والمساحة وعدد الغرف، ولو ملقيتش حاجة تقدر تسيب طلب من صفحة «اطلب عقار».</p>'),
        (N'services.rent', N'تأجير',
         N'<h2>تأجير</h2><p>شقق ومحلات للإيجار في المحلة الكبرى، بنفس الكود المرجعي وسعر مكتوب أو «عند الطلب».</p>')
       ) AS v (BlockKey, Title, BodyHtml)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.ContentBlocks c WHERE c.BlockKey = v.BlockKey AND c.Locale = N'ar');
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Nothing to undo. Removing rows the owner may have edited is not a migration, and the
            // corrections above are guarded so re-running them is a no-op.
        }
    }
}
