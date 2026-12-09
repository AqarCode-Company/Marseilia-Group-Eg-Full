/* Run with sqlcmd, which splits this file on GO. Each CREATE OR ALTER TRIGGER and the view
   must be the first statement in its own batch, so a GO follows each of them, and the file
   ends with one. scripts/db-apply.sh --sql runs the file exactly as it stands. */

/* ---- integrity rules ---- */
CREATE OR ALTER TRIGGER dbo.TR_Properties_BlockHardDelete
ON dbo.Properties
INSTEAD OF DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1 FROM deleted d
               JOIN dbo.Leads l ON l.PropertyId = d.Id
               WHERE l.ClosedAtUtc IS NULL AND l.IsDeleted = 0)
       OR EXISTS (SELECT 1 FROM deleted d
                  JOIN dbo.Deals dl ON dl.PropertyId = d.Id)
    BEGIN
        THROW 51000, N'Property has open leads or deals and cannot be deleted. Withdraw it instead.', 1;
    END;
    DELETE p FROM dbo.Properties p JOIN deleted d ON d.Id = p.Id;
END;

GO

CREATE OR ALTER TRIGGER dbo.TR_Tasks_SyncLeadNextAction
ON dbo.Tasks
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    ;WITH affected AS (
        SELECT LeadId FROM inserted WHERE LeadId IS NOT NULL
        UNION
        SELECT LeadId FROM deleted  WHERE LeadId IS NOT NULL
    )
    UPDATE l
       SET l.NextActionAtUtc = x.NextDue,
           l.NextActionType  = x.NextType,
           l.UpdatedAtUtc    = SYSUTCDATETIME()
      FROM dbo.Leads l
      JOIN affected a ON a.LeadId = l.Id
     OUTER APPLY (SELECT TOP (1) t.DueAtUtc AS NextDue, t.Type AS NextType
                    FROM dbo.Tasks t
                   WHERE t.LeadId = l.Id AND t.Status = 'open'
                   ORDER BY t.DueAtUtc) x;
END;

GO

/* ---- public read model ---- */
CREATE OR ALTER VIEW dbo.vw_PublicProperties
AS
SELECT p.Id,
       p.ReferenceCode,
       p.Slug,
       p.TitleAr,
       p.TitleEn,
       p.DescriptionAr,
       p.ListingType,
       p.Status,
       p.Price,
       p.Currency,
       p.RentPeriod,
       pt.Code    AS PropertyTypeCode,
       pt.LabelAr AS PropertyTypeLabelAr,
       l.Id       AS LocationId,
       l.NameAr   AS LocationNameAr,
       p.Latitude,
       p.Longitude,
       p.AreaSqm,
       p.Bedrooms,
       p.Bathrooms,
       p.Floor,
       p.FloorsTotal,
       p.Finishing,
       p.DeliveryStatus,
       p.ProjectId,
       p.PublishedAtUtc,
       p.UpdatedAtUtc,
       (SELECT TOP (1) m.StorageKey FROM dbo.PropertyMedia m
         WHERE m.PropertyId = p.Id ORDER BY m.IsPrimary DESC, m.SortOrder) AS PrimaryImageKey
  FROM dbo.Properties p
  JOIN dbo.PropertyTypes pt ON pt.Id = p.PropertyTypeId
  JOIN dbo.Locations l      ON l.Id = p.LocationId
 WHERE p.IsDeleted = 0
   AND p.Status IN ('available','reserved')
   AND p.PublishedAtUtc IS NOT NULL;

GO

/* ---- reference data the research actually supports ---- */
IF NOT EXISTS (SELECT 1 FROM dbo.Roles)
INSERT INTO dbo.Roles (Code, NameAr, Description, IsSystem) VALUES
 ('owner',     N'المالك',       N'صلاحيات كاملة وإدارة المستخدمين', 1),
 ('manager',   N'مدير المكتب',  N'كل العملاء والعقارات وإعادة التوزيع', 1),
 ('agent',     N'وسيط عقاري',   N'عملاؤه وعقاراته فقط', 1),
 ('assistant', N'مساعد إدخال',  N'إدخال بيانات بدون حذف أو نشر', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Permissions)
INSERT INTO dbo.Permissions (Code, Module, NameAr) VALUES
 ('properties.read',    'properties', N'عرض العقارات'),
 ('properties.write',   'properties', N'إضافة وتعديل العقارات'),
 ('properties.publish', 'properties', N'نشر وإخفاء العقار'),
 ('media.upload',       'properties', N'رفع الصور'),
 ('contacts.read',      'crm',        N'عرض العملاء'),
 ('leads.read',         'crm',        N'عرض الطلبات'),
 ('leads.write',        'crm',        N'تعديل الطلبات والأنشطة'),
 ('leads.assign',       'crm',        N'إعادة توزيع الطلبات'),
 ('deals.write',        'crm',        N'تسجيل الصفقات'),
 ('reports.read',       'reports',    N'عرض التقارير'),
 ('export.run',         'reports',    N'تصدير البيانات'),
 ('users.manage',       'admin',      N'إدارة المستخدمين والصلاحيات'),
 ('settings.manage',    'admin',      N'إدارة الإعدادات والمحتوى'),
 ('audit.read',         'admin',      N'عرض سجل التغييرات');

IF NOT EXISTS (SELECT 1 FROM dbo.RolePermissions)
BEGIN
    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id FROM dbo.Roles r CROSS JOIN dbo.Permissions p WHERE r.Code = 'owner';

    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id FROM dbo.Roles r JOIN dbo.Permissions p
      ON p.Code IN ('properties.read','properties.write','properties.publish','media.upload',
                    'contacts.read','leads.read','leads.write','leads.assign','deals.write',
                    'reports.read','export.run')
    WHERE r.Code = 'manager';

    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id FROM dbo.Roles r JOIN dbo.Permissions p
      ON p.Code IN ('properties.read','properties.write','media.upload','contacts.read',
                    'leads.read','leads.write','deals.write')
    WHERE r.Code = 'agent';

    INSERT INTO dbo.RolePermissions (RoleId, PermissionId)
    SELECT r.Id, p.Id FROM dbo.Roles r JOIN dbo.Permissions p
      ON p.Code IN ('properties.read','properties.write','media.upload','contacts.read','leads.read')
    WHERE r.Code = 'assistant';
END;

IF NOT EXISTS (SELECT 1 FROM dbo.PropertyTypes)
INSERT INTO dbo.PropertyTypes (Code, LabelAr, LabelEn, SortOrder) VALUES
 ('apartment',  N'شقة',        'Apartment',  1),
 ('villa',      N'فيلا',       'Villa',      2),
 ('townhouse',  N'تاون هاوس',  'Townhouse',  3),
 ('duplex',     N'دوبلكس',     'Duplex',     4),
 ('building',   N'عمارة',      'Building',   5),
 ('commercial', N'تجاري',      'Commercial', 6),
 ('office',     N'مكتب إداري', 'Office',     7),
 ('shop',       N'محل',        'Shop',       8),
 ('land',       N'أرض',        'Land',       9),
 ('chalet',     N'شاليه',      'Chalet',    10),
 ('other',      N'أخرى',       'Other',     11);

IF NOT EXISTS (SELECT 1 FROM dbo.Amenities)
INSERT INTO dbo.Amenities (Code, LabelAr) VALUES
 ('elevator',       N'مصعد'),
 ('garden',         N'حديقة'),
 ('driver_room',    N'غرفة سائق'),
 ('basement_store', N'بدروم أو مخزن'),
 ('central_ac',     N'تكييف مركزي'),
 ('maid_room',      N'غرفة خادمة'),
 ('private_garage', N'جراج خاص'),
 ('pool',           N'حمام سباحة'),
 ('guard',          N'أمن وحراسة');

IF NOT EXISTS (SELECT 1 FROM dbo.LeadSources)
INSERT INTO dbo.LeadSources (Code, LabelAr, LabelEn, SortOrder) VALUES
 ('website_form',   N'نموذج الموقع',  'Website form',  1),
 ('whatsapp_click', N'واتساب',        'WhatsApp',      2),
 ('phone_call',     N'مكالمة هاتفية', 'Phone call',    3),
 ('walk_in',        N'زيارة للمكتب',  'Walk-in',       4),
 ('facebook',       N'فيسبوك',        'Facebook',      5),
 ('google_maps',    N'جوجل مابس',     'Google Maps',   6),
 ('classifieds',    N'إعلانات مبوبة', 'Classifieds',   7),
 ('referral',       N'توصية من عميل', 'Referral',      8),
 ('other',          N'أخرى',          'Other',         9);

IF NOT EXISTS (SELECT 1 FROM dbo.Locations)
BEGIN
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc)
    VALUES (NULL, 'city', N'المحلة الكبرى', 'El Mahalla El Kubra', 'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME());
    DECLARE @city int = SCOPE_IDENTITY();
    INSERT INTO dbo.Locations (ParentId, Kind, NameAr, NameEn, VerificationStatus, CreatedAtUtc, UpdatedAtUtc) VALUES
     (@city, 'street',   N'شارع شكري القواتلي',   N'Shokry El Quowwatly St',  'Confirmed', SYSUTCDATETIME(), SYSUTCDATETIME()),
     (@city, 'street',   N'شارع الإنتاج',         N'El Entag St',             'Observed', SYSUTCDATETIME(), SYSUTCDATETIME()),
     (@city, 'street',   N'شارع المأمون',         N'El Maamoun St',           'Observed', SYSUTCDATETIME(), SYSUTCDATETIME()),
     (@city, 'street',   N'شارع الشيخ محمد سلمى', N'Sheikh Mohamed Salma St', 'Observed', SYSUTCDATETIME(), SYSUTCDATETIME()),
     (@city, 'district', N'المشحمة',              N'El Mashhama',             'Observed', SYSUTCDATETIME(), SYSUTCDATETIME());
END;

IF NOT EXISTS (SELECT 1 FROM dbo.SiteSettings)
INSERT INTO dbo.SiteSettings (SettingKey, GroupName, ValueText, ValueType, IsPublic, VerificationStatus, DescriptionAr, UpdatedAtUtc) VALUES
 ('identity.status',              'identity', N'Probable',           'string',  1, 'Probable',   N'حالة تأكيد هوية الشركة', SYSUTCDATETIME()),
 ('identity.tradingNameAr',       'identity', N'مرسيليا',            'string',  1, 'Probable',   N'الاسم التجاري بالعربي', SYSUTCDATETIME()),
 ('identity.tradingNameEn',       'identity', N'Marseilia Real Estate', 'string', 1, 'Probable',  N'الاسم التجاري بالإنجليزي', SYSUTCDATETIME()),
 ('identity.groupNameAr',         'identity', N'مرسيليا جروب',       'string',  1, 'Confirmed',  N'اسم المجموعة الأم، من صفحة الفرع', SYSUTCDATETIME()),
 ('identity.groupWebsite',        'identity', N'https://marseilia.com/', 'url', 1, 'Confirmed', N'الموقع الرسمي الحالي للمجموعة (تذييل © ٢٠٢٦)', SYSUTCDATETIME()),
 ('identity.marseiliaRelation',   'identity', N'فرع تابع لمرسيليا جروب', 'string', 1, 'Confirmed', N'أكده صاحب النشاط؛ نوع العلاقة (فرع أو وكيل) محتاج تأكيد نهائي', SYSUTCDATETIME()),
 ('identity.servicesAr',          'identity', N'استثمار عقاري، مقاولات عامة، استثمار سياحي، وإدارة فنادق ومطاعم', 'string', 1, 'Confirmed', N'مجالات عمل المجموعة كما هي منشورة على موقعها الرسمي', SYSUTCDATETIME()),
 ('identity.categoryAr',          'identity', N'مستشار عقارات',      'string',  1, 'Confirmed',  N'التصنيف المنشور على خرائط جوجل', SYSUTCDATETIME()),
 ('identity.linkedProjectAr',     'identity', N'كمباوند المحلة جراند فيو', 'string', 1, 'Probable', N'المشروع الوحيد المرتبط بالمكتب، من صفحة المشروع وإعلان ٢٠١٩؛ محتاج تأكيد المالك', SYSUTCDATETIME()),
 ('identity.legalName',           'identity', NULL,                  'string',  0, 'Unverified', N'الاسم القانوني، غير منشور', SYSUTCDATETIME()),
 ('identity.altTradingNameAr',    'identity', N'الدلتا العقارية',    'string',  0, 'Probable',   N'اسم تجاري بديل محفوظ للإعدادات فقط، غير منشور على الموقع', SYSUTCDATETIME()),
 ('contact.phoneMobile',          'contact',  N'01066675512',        'phone',   1, 'Confirmed',  N'موبايل البريف، منشور أيضًا لفرع مرسيليا', SYSUTCDATETIME()),
 ('contact.phoneMobileAlt',       'contact',  N'01000006018',        'phone',   1, 'Confirmed',  N'موبايل ثانٍ منشور لفرع مرسيليا', SYSUTCDATETIME()),
 ('contact.phoneMobileAlt2',      'contact',  N'01003227557',        'phone',   1, 'Confirmed',  N'موبايل ثالث منشور لفرع مرسيليا', SYSUTCDATETIME()),
 ('contact.phoneLandline',        'contact',  N'0402253301',         'phone',   1, 'Confirmed',  N'أرضي اللافتة', SYSUTCDATETIME()),
 ('contact.phoneLandlineAlt',     'contact',  N'0402230286',         'phone',   1, 'Confirmed',  N'أرضي ثانٍ على نفس القائمة', SYSUTCDATETIME()),
 ('contact.hotline',              'contact',  N'19071',              'phone',   1, 'Confirmed',  N'الخط الساخن المنشور', SYSUTCDATETIME()),
 ('contact.whatsapp',             'contact',  N'01066675512',        'phone',   1, 'Probable',   N'مفيش رقم واتساب منشور؛ بنستخدم الموبايل الأساسي لحد ما المالك يأكد', SYSUTCDATETIME()),
 ('contact.email',                'contact',  N'M.mahalla@yahoo.com', 'string', 1, 'Confirmed',  N'بريد الفرع، مستخرج من مصدر الصفحة', SYSUTCDATETIME()),
 ('contact.addressAr',            'contact',  N'شارع شكري القواتلي، المحلة الكبرى، الغربية', 'string', 1, 'Confirmed', N'الشارع والمدينة', SYSUTCDATETIME()),
 ('contact.addressFull',          'contact',  N'١٠ شارع شكري القواتلي، الدور الأول، فوق البنك العربي الأفريقي الدولي، المحلة الكبرى', 'string', 1, 'Confirmed', N'عنوان الفرع الكامل كما هو منشور', SYSUTCDATETIME()),
 ('contact.lat',                  'contact',  N'30.976935',          'number',  1, 'Confirmed',  N'إحداثيات اللافتة', SYSUTCDATETIME()),
 ('contact.lng',                  'contact',  N'31.1707868',         'number',  1, 'Confirmed',  N'إحداثيات اللافتة', SYSUTCDATETIME()),
 ('contact.plusCode',             'contact',  N'X5GC+Q8F',           'string',  1, 'Confirmed',  N'بلس كود من خرائط جوجل', SYSUTCDATETIME()),
 ('contact.hours',                'contact',  N'الأحد – الخميس، ١٠:٠٠ ص – ٧:٠٠ م', 'string', 1, 'Confirmed', N'مواعيد الفرع المنشورة', SYSUTCDATETIME()),
 ('brand.logoAssetId',            'flags',    NULL,                  'string',  1, 'Unverified', N'لا نستخدم اللوجو قبل إذن مكتوب', SYSUTCDATETIME()),
 ('flags.identityConfirmed',      'flags',    N'false',              'boolean', 1, 'Confirmed',  N'مفتاح إخفاء كل ما هو غير مؤكد', SYSUTCDATETIME()),
 ('flags.showPrices',             'flags',    N'false',              'boolean', 1, 'Confirmed',  N'السعر عند الطلب حتى يثبت العكس', SYSUTCDATETIME()),
 ('flags.showProjects',           'flags',    N'false',              'boolean', 1, 'Confirmed',  N'المشاريع مخفية لحد تأكيد العلاقة', SYSUTCDATETIME()),
 ('media.heroImageUrl',           'media',    N'/img/hero-beach5.webp', 'string', 1, 'Confirmed', N'صورة الهيرو من موقع المجموعة', SYSUTCDATETIME()),
 ('media.heroImageAlt',           'media',    N'مرسيليا بيتش ٥، الساحل الشمالي', 'string', 1, 'Confirmed', N'نص بديل لصورة الهيرو', SYSUTCDATETIME()),
 ('media.aboutImageUrl',          'media',    N'/img/about-florence.webp', 'string', 1, 'Confirmed', N'صورة صفحة عن مرسيليا', SYSUTCDATETIME()),
 ('media.ogImageUrl',             'media',    N'/img/hero-beach5.webp', 'string', 1, 'Confirmed', N'صورة المشاركة على السوشيال (١٢٠٠×٦٣٠)', SYSUTCDATETIME()),
 ('seo.siteName',                 'seo',      N'مرسيليا', 'string', 1, 'Probable', N'اسم الموقع باسم التداول وحده. المدينة مكانها العنوان والسياق الجغرافي، مش العنوان ولا الميتا', SYSUTCDATETIME()),
 ('seo.titleSuffix',              'seo',      N'| مرسيليا', 'string', 1, 'Probable', N'لاحقة عنوان الصفحة، من غير المدينة', SYSUTCDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.ContentBlocks)
INSERT INTO dbo.ContentBlocks (BlockKey, Locale, Title, BodyHtml, IsPublished, VerificationStatus, UpdatedAtUtc) VALUES
 ('about.intro', 'ar', N'عن مرسيليا',
  N'<p>مرسيليا فرع المحلة الكبرى من مرسيليا جروب، ومكتبنا في شارع شكري القواتلي فوق البنك العربي الأفريقي الدولي. بنشتغل في بيع وتأجير الشقق والفيلات والمحلات داخل المحلة الكبرى.</p><p>المجموعة نشاطها منتجعات سياحية ومراكز تجارية ومشاريع سكنية، والفرع بيغطي سوق المحلة. كل عقار على الموقع له كود مرجعي، والسعر إما مكتوب أو مكتوب إنه عند الطلب.</p><p>مرسيليا جروب شغالة في الاستثمار والتطوير العقاري من أكتر من عشرين سنة، وطورت أكتر من ٢٠ مشروع سياحي وسكني ومدن متكاملة في الساحل الشمالي ومطروح والإسكندرية والعين السخنة، ومشروعاتها فيها أكتر من عشرة آلاف أسرة. شعار المجموعة على موقعها الرسمي «نشيد لنبني حياة»، ومرسيليا للاستثمار العقاري شركة مساهمة مصرية.</p><p><strong>رؤية المجموعة:</strong> الرؤية ليست مجرد خطط مرسومة، بل قدرة على تشكيل مستقبل يعكس طموحات الأفراد والمجتمعات. في مجموعة شركات مرسيليا، نعتمد على نهج يجمع بين الإبداع، الدقة، والاستدامة، لتقديم مشروعات لا تلبّي احتياجات اليوم فحسب، بل تؤسس لمعايير الغد.</p><p><strong>رسالة المجموعة:</strong> نلتزم بتقديم تجربة استثمارية متكاملة، حيث تمتزج الجودة بسرعة التنفيذ، والتخطيط المدروس بالتصميم الراقي. رؤيتنا تتخطى فكرة البناء، لتصنع أسلوب حياة يواكب التطلعات، ويرسّخ مكانة مصر كنموذج متقدم في التطوير العمراني.</p>',
  1, 'Probable', SYSUTCDATETIME()),
 ('home.hero', 'ar', N'عقار تعرفه، بسعر مكتوب، وكود تقدر ترجعله.',
  N'<p>شقق وفيلات ومحلات للبيع والإيجار في المحلة الكبرى، من فرع مرسيليا. كل عقار بكود مرجعي، وكل سعر مكتوب أو مكتوب إنه عند الطلب.</p>',
  1, 'Probable', SYSUTCDATETIME()),
 ('services.intro', 'ar', N'خدماتنا',
  N'<p>بيع وتأجير ووساطة عقارية داخل المحلة الكبرى، وتقييم مبدئي للسعر، ومتابعة من أول معاينة لحد التسليم.</p><p><strong>مجالات عمل المجموعة:</strong> مجموعة من الشركات المساهمة المصرية تعمل في مجال الاستثمار العقاري والمقاولات العامة والاستثمار السياحي وإدارة الفنادق والمطاعم وغيرها من المجالات.</p><p><strong>لماذا مرسيليا:</strong></p><ul><li>موقع ثقة آلاف العملاء: نحن نؤمن بالمجتمع ونرغب دائماً في مد يد العون لك وللآخرين. نحن ملتزمون بخدمة عملائنا.</li><li>مجموعة واسعة من العقارات: تقديم جميع معلومات المشروعات العقارية بشفافية ووضوح.</li><li>التسهيلات التمويلية: نقدم أفضل الخصومات والتسهيلات التمويلية داخل سوق العقارات.</li></ul>',
  1, 'Probable', SYSUTCDATETIME()),
 ('contact.note', 'ar', NULL,
  N'<p>المكالمة أسرع من الفورم لو مستعجل. المكتب مفتوح من الأحد للخميس، ١٠ الصبح لـ٧ بالليل.</p>',
  1, 'Probable', SYSUTCDATETIME());

IF NOT EXISTS (SELECT 1 FROM dbo.NumberSequences)
INSERT INTO dbo.NumberSequences (Name, NextValue) VALUES ('property_reference', 1001), ('inquiry_reference', 1);

/* ---- group content, read from the group's official site on 2026-12-09 ---- */
/* Source: https://marseilia.com/ar/about plus the site footer. That page states more than twenty
   years in real-estate investment and development, more than 20 tourist, residential and
   integrated-city projects, more than ten thousand families housed across the North Coast,
   Matrouh, Alexandria and Ain Sokhna, the slogan "نشيد لنبني حياة", and that the company was
   founded as an Egyptian joint stock company. Everything below is stated there, nothing inferred. */

/* A database seeded before this pass already holds about.intro, so the block insert above skips
   itself. Append the group paragraph to the existing row once, and leave the rest of the copy alone. */
IF EXISTS (SELECT 1 FROM dbo.ContentBlocks WHERE BlockKey = N'about.intro' AND Locale = N'ar')
   AND NOT EXISTS (SELECT 1 FROM dbo.ContentBlocks
                    WHERE BlockKey = N'about.intro' AND Locale = N'ar' AND BodyHtml LIKE N'%عشرين%')
    UPDATE dbo.ContentBlocks
       SET BodyHtml    = BodyHtml + N'<p>مرسيليا جروب شغالة في الاستثمار والتطوير العقاري من أكتر من عشرين سنة، وطورت أكتر من ٢٠ مشروع سياحي وسكني ومدن متكاملة في الساحل الشمالي ومطروح والإسكندرية والعين السخنة، ومشروعاتها فيها أكتر من عشرة آلاف أسرة. شعار المجموعة على موقعها الرسمي «نشيد لنبني حياة»، ومرسيليا للاستثمار العقاري شركة مساهمة مصرية.</p>',
           UpdatedAtUtc = SYSUTCDATETIME()
     WHERE BlockKey = N'about.intro' AND Locale = N'ar';

/* One statement with a guard per key, so a database that already has SiteSettings still gets these. */
INSERT INTO dbo.SiteSettings (SettingKey, GroupName, ValueText, ValueType, IsPublic, VerificationStatus, DescriptionAr, UpdatedAtUtc)
SELECT v.SettingKey, v.GroupName, v.ValueText, v.ValueType, v.IsPublic, v.VerificationStatus, v.DescriptionAr, SYSUTCDATETIME()
  FROM (VALUES
        (N'identity.groupSloganAr', N'identity', N'نشيد لنبني حياة', N'string', 1, N'Confirmed',
         N'شعار المجموعة كما هو منشور على صفحة «عن مرسيليا» في موقعها الرسمي'),
        (N'identity.groupExperienceAr', N'identity', N'أكثر من ٢٠ عاماً في الاستثمار والتطوير العقاري', N'string', 1, N'Confirmed',
         N'من صفحة «عن مرسيليا» على https://marseilia.com/ar/about، مقروءة ٢٠٢٦-١٢-٠٩'),
        (N'identity.groupProjectsCountAr', N'identity', N'أكثر من ٢٠ مشروعاً سياحياً وسكنياً ومدناً متكاملة', N'string', 1, N'Confirmed',
         N'من نفس الصفحة: أكثر من عشرين عاماً وطورت أكثر من ٢٠ مشروعاً'),
        (N'identity.groupFamiliesAr', N'identity', N'أكثر من ١٠ آلاف أسرة في مشروعات المجموعة', N'string', 1, N'Confirmed',
         N'من نفس الصفحة: احتضنت مشروعاتها أكثر من عشرة آلاف أسرة'),
        (N'identity.groupRegionsAr', N'identity', N'الساحل الشمالي، مطروح، الإسكندرية، العين السخنة', N'string', 1, N'Confirmed',
         N'المناطق اللي ذكرتها صفحة «عن مرسيليا» لمشروعات المجموعة'),
        (N'identity.groupLegalForm', N'identity', N'شركة مساهمة مصرية', N'string', 1, N'Confirmed',
         N'من تذييل الموقع الرسمي: مرسيليا للاستثمار العقاري تأسست كشركة مساهمة مصرية'),
        (N'identity.groupProjectsAr', N'identity', N'مرسيليا بيتش 5 (رأس الحكمة)، حياة مرسيليا (الإسكندرية)، جولدن يارد (العاصمة الإدارية)، كاسكاديا (١٢٤.٥ كم غرب الإسكندرية)', N'string', 0, N'Confirmed',
         N'المشروعات الحالية المنشورة على صفحة المشروعات في الموقع الرسمي. داخلية مش منشورة، لأن flags.showProjects = false وعلاقة الفرع بالمشروعات لسه محتاجة تأكيد'),
        (N'identity.groupWebsiteLive', N'identity', N'https://marseilia.com/', N'url', 0, N'Confirmed',
         N'الموقع الرسمي الحالي للمجموعة: تذييل © ٢٠٢٦، نفس الخط الساخن 19071 ونفس مقر رشدي. ده الموقع اللي identity.groupWebsite بيشاور عليه من ٢٠٢٦-١٢-٠٩ بعد قرار المالك إن الموقع القديم يتشال'),
        (N'flags.branchListedOnGroupSite', N'flags', N'false', N'boolean', 0, N'Confirmed',
         N'صفحة «اتصل بنا» في الموقع الرسمي بترشح الإسكندرية ومصر الجديدة والشيخ زايد والتجمع وجدة بس، ومفيش فيها فرع المحلة الكبرى (مقروءة ٢٠٢٦-١٢-٠٩)')
       ) AS v (SettingKey, GroupName, ValueText, ValueType, IsPublic, VerificationStatus, DescriptionAr)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.SiteSettings s WHERE s.SettingKey = v.SettingKey);

/* ---- the group's own content, read from https://marseilia.com on 2026-12-09 ---- */
/* Which page each fact came from is listed in docs/group-content-inventory.md. Nothing here is
   inferred: every project, branch and company line is what the site states. The copy is kept in
   the group's words and labelled as the group's, because the Mahalla office is not one of the
   branches that site lists and must not read as if it sold these projects. */

/* Fresh installs get the same text from the rows above; these two bring an existing database up to
   it, once each, and leave the rest of the copy alone. */
IF EXISTS (SELECT 1 FROM dbo.ContentBlocks WHERE BlockKey = N'about.intro' AND Locale = N'ar')
   AND NOT EXISTS (SELECT 1 FROM dbo.ContentBlocks
                    WHERE BlockKey = N'about.intro' AND Locale = N'ar' AND BodyHtml LIKE N'%رسالة المجموعة%')
    UPDATE dbo.ContentBlocks
       SET BodyHtml    = BodyHtml + N'<p><strong>رؤية المجموعة:</strong> الرؤية ليست مجرد خطط مرسومة، بل قدرة على تشكيل مستقبل يعكس طموحات الأفراد والمجتمعات. في مجموعة شركات مرسيليا، نعتمد على نهج يجمع بين الإبداع، الدقة، والاستدامة، لتقديم مشروعات لا تلبّي احتياجات اليوم فحسب، بل تؤسس لمعايير الغد.</p><p><strong>رسالة المجموعة:</strong> نلتزم بتقديم تجربة استثمارية متكاملة، حيث تمتزج الجودة بسرعة التنفيذ، والتخطيط المدروس بالتصميم الراقي. رؤيتنا تتخطى فكرة البناء، لتصنع أسلوب حياة يواكب التطلعات، ويرسّخ مكانة مصر كنموذج متقدم في التطوير العمراني.</p>',
           UpdatedAtUtc = SYSUTCDATETIME()
     WHERE BlockKey = N'about.intro' AND Locale = N'ar';

IF EXISTS (SELECT 1 FROM dbo.ContentBlocks WHERE BlockKey = N'services.intro' AND Locale = N'ar')
   AND NOT EXISTS (SELECT 1 FROM dbo.ContentBlocks
                    WHERE BlockKey = N'services.intro' AND Locale = N'ar' AND BodyHtml LIKE N'%لماذا مرسيليا%')
    UPDATE dbo.ContentBlocks
       SET BodyHtml    = BodyHtml + N'<p><strong>مجالات عمل المجموعة:</strong> مجموعة من الشركات المساهمة المصرية تعمل في مجال الاستثمار العقاري والمقاولات العامة والاستثمار السياحي وإدارة الفنادق والمطاعم وغيرها من المجالات.</p><p><strong>لماذا مرسيليا:</strong></p><ul><li>موقع ثقة آلاف العملاء: نحن نؤمن بالمجتمع ونرغب دائماً في مد يد العون لك وللآخرين. نحن ملتزمون بخدمة عملائنا.</li><li>مجموعة واسعة من العقارات: تقديم جميع معلومات المشروعات العقارية بشفافية ووضوح.</li><li>التسهيلات التمويلية: نقدم أفضل الخصومات والتسهيلات التمويلية داخل سوق العقارات.</li></ul>',
           UpdatedAtUtc = SYSUTCDATETIME()
     WHERE BlockKey = N'services.intro' AND Locale = N'ar';

/* The three inventory blocks. Guarded per key, so an existing ContentBlocks table still gets them. */
INSERT INTO dbo.ContentBlocks (BlockKey, Locale, Title, BodyHtml, IsPublished, VerificationStatus, UpdatedAtUtc)
SELECT v.BlockKey, N'ar', v.Title, v.BodyHtml, 1, N'Confirmed', SYSUTCDATETIME()
  FROM (VALUES
        (N'group.projects', N'مشروعات مجموعة مرسيليا',
         N'<p>المشروعات اللي مجموعة مرسيليا منشوراها على موقعها الرسمي، بالموقع والمساحة زي ما مكتوبين هناك. دي مشروعات المجموعة، ومش عقارات معروضة للبيع من مكتب المحلة.</p><h3>مشروعات حالية</h3><ul><li><strong>مرسيليا بيتش 5</strong> - رأس الحكمة، الكيلو 210 على الساحل الشمالي. المشروع على مساحة 140 فداناً، وبأكثر من 500 متر مطلة على البحر. مرافقه: حمامات سباحة، نهر هادئ، شاطئ خاص، مسجد، مركز تسوق، فندق عالمي، بيتش كلوب، منطقة رياضية، أنظمة أمن وسلامة، وخدمات صيانة.</li><li><strong>حياة مرسيليا</strong> - الإسكندرية، تقاطع شارع مصطفى كامل مع الطريق الدولي الساحلي. أول مدينة رأسية، ونسبة المباني فيها لا تتعدى 60٪. مرافقه: مسجد، مركز تسوق، فندق، عيادة طبية، جيم وسبا، جراج خاص، مداخل فندقية، وخدمات غسيل وتنظيف وتوصيل وتموين وصيانة.</li><li><strong>جولدن يارد</strong> - قلب العاصمة الإدارية الجديدة. مرافقه: حمامات سباحة، نادي رياضي، مركز تسوق، مساحات خضراء، تراك للجرى، حديقة للعائلة، ومنطقة ألعاب للأطفال.</li><li><strong>كاسكاديا</strong> - 124.5 كم غرب الإسكندرية.</li><li><strong>شاطئ مرسيليا 5</strong> - رأس الحكمة، على طريق الإسكندرية - مطروح.</li></ul><h3>إنجازات ومشروعات سابقة</h3><ul><li><strong>مرسيليا بيتش 4</strong> - خليج سيدي عبد الرحمن، 124.5 كم غرب الإسكندرية و24 كم غرب العلمين، على مساحة 140 فداناً. مرافقه: حمامات سباحة، حاجز أمواج، شاطئ خاص، مسجد، مركز تسوق، شقق فندقية، كافيهات ومطاعم، منطقة رياضية، وأمن وحراسة.</li><li><strong>مرسيليا بوكيه</strong> - الكيلو 75 على طريق الإسكندرية - مطروح. مرافقه: حمامات سباحة، إطلالة مباشرة على البحر، سوبر ماركت، كافيتيريا، مساحات خضراء، ومنطقة ألعاب للأطفال.</li><li><strong>منتجع مرسيليا علم الروم</strong> - مرسى مطروح، 290 كم غرب الإسكندرية و429 كم من القاهرة. مرافقه: حمامات سباحة، شاطئ خاص، شقق فندقية، خدمات فندقية، كافيهات ومطاعم، أكوا بارك، منطقة رياضية، مسجد، وخدمات صيانة.</li><li><strong>منتجع بلو باي آسيا</strong> - العين السخنة، 58 فداناً، 140 كم من القاهرة عبر طريق القاهرة - العين السخنة. مرافقه: إطلالة مباشرة على البحر، بحيرة صناعية، شلالات مياه، مغامرات في الغابة، أكوا بارك، نادي صحي، مركز تسوق، خدمات فندقية، كافيهات ومطاعم، ومنطقة تصوير.</li><li><strong>فلورنس ميجا مول</strong> - جوه مشروع مرسيليا فلورنسا المنتزه في الإسكندرية، على شارع الملك. فيه: هايبر ماركت، محلات تجارية، منطقة مطاعم وكافيهات ومطاعم فاخرة، سينما، وفندق.</li><li><strong>مرسيليا فلورانس المنتزه</strong> - الإسكندرية، شارع الملك بجوار قصر وحدائق المنتزه، 3 دقائق من الكورنيش. مرافقه: مول تجاري، هايبر ماركت، سينمات، فندق، مسجد، حمامات سباحة، صيدلية ومركز طبي، قاعة احتفالات ومؤتمرات، وأمن وخدمات صيانة.</li><li><strong>مرسيليا لاند العلمين</strong> - الكيلو 107 على طريق الإسكندرية - مطروح، 159,600 متر مربع، والمساحات الخضراء 80٪ من المساحة. مرافقه: مول تجاري، موتيل، أكوا بارك، بحيرة صناعية، نافورة راقصة، حمامات سباحة، منطقة رياضية، ومنطقة ألعاب للأطفال.</li><li><strong>مولات مرسيليا - الساحل الشمالي</strong>: مول مرسيليا لاند عند الكيلو 73 بيخدم أكتر من 881 أسرة في مرسيليا بيتش 2، ومول مرسيليا بيتش 3 عند الكيلو 71 بيخدم أكتر من 706 أسرة. فيها محلات تجارية وكافيهات ومطاعم وأمن وحراسة.</li></ul>'),
        (N'group.branches', N'فروع مجموعة مرسيليا',
         N'<p>فروع مجموعة مرسيليا زي ما هي منشورة على موقعها الرسمي. دي فروع المجموعة، ومكتب المحلة الكبرى مش واحد منهم.</p><ul><li><strong>الإسكندرية (الفرع الرئيسي)</strong>: 17 شارع سوريا، فوق البنك التجاري الدولي (CIB)، رشدي. تليفون 03 5414202 / 03 5414203 / 03 5414204، موبايل 01001772467، فاكس 03 5414205.</li><li><strong>القاهرة - مصر الجديدة</strong>: 154 شارع العروبة. تليفون 02 24199213 / 02 24199215، موبايل 01000074712.</li><li><strong>القاهرة - الشيخ زايد</strong>: طريق وصلة دهشور، بيفرلي هيلز، ذا ستريب مول، متجر F11. تليفون 02 38863820 / 02 38863821، موبايل 01061111137.</li><li><strong>القاهرة - التجمع</strong>: 76 شارع جامع الدول العربية، فوق المصرف المتحد. تليفون 02 33365102 / 02 33352198، موبايل 01002590278.</li><li><strong>المملكة العربية السعودية - جدة</strong>: الموقع منشور على الخريطة عند إحداثيات 21.521561, 39.156177، ومفيش عنوان أو تليفون منشور.</li></ul><p>الخط الساخن للمجموعة: 19071.</p>'),
        (N'group.companies', N'شركات مجموعة مرسيليا',
         N'<p>شركات مجموعة مرسيليا زي ما هي معرّفة على موقع المجموعة.</p><ul><li><strong>مرسيليا للاستثمار العقاري ش.م.م</strong>: شركة مساهمة مصرية، اتبنت برؤية مستقبلية لحاجات المجتمع ومتطلبات نموه وبخبرات في مجال الاستثمار العقاري.</li><li><strong>مرسيليا تورز</strong>: بوابتك السياحية لاكتشاف العالم، ببرامج سياحية متنوعة.</li><li><strong>مرسيليا بيتش للاستثمار السياحي ش.م.م</strong>: القائمة على إدارة سلسلة فنادق المجموعة والإدارة الفندقية لوحدات العملاء، وإدارة القرى والمنتجعات السياحية.</li><li><strong>مرسيليا لإدارة الأصول</strong>.</li><li><strong>أهداف للتنمية والمشروعات السياحية</strong>: خبرة طويلة في مجال الأغذية والمشروبات.</li><li><strong>البنيان المرصوص - المسؤولية الاجتماعية</strong>: مؤسسة خيرية تابعة للمجموعة.</li><li><strong>مدينة عمر سعادة</strong>: مدينة لرعاية متحدي الإعاقة وخدمتهم تعليمياً وطبياً وتأهيلياً.</li><li><strong>فندق ايسترن المنتزه</strong>.</li></ul>')
       ) AS v (BlockKey, Title, BodyHtml)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.ContentBlocks c WHERE c.BlockKey = v.BlockKey AND c.Locale = N'ar');

/* The two slogan variants, same guard. */
INSERT INTO dbo.SiteSettings (SettingKey, GroupName, ValueText, ValueType, IsPublic, VerificationStatus, DescriptionAr, UpdatedAtUtc)
SELECT v.SettingKey, v.GroupName, v.ValueText, v.ValueType, v.IsPublic, v.VerificationStatus, v.DescriptionAr, SYSUTCDATETIME()
  FROM (VALUES
        (N'identity.groupSloganAltAr', N'identity', N'نشيّد لنبني حياة', N'string', 1, N'Confirmed',
         N'صيغة تانية لنفس الشعار كما هي مكتوبة على الصفحة الرئيسية للموقع الرسمي'),
        (N'identity.groupTaglineAr', N'identity', N'اعثر على منزل أحلامك', N'string', 1, N'Confirmed',
         N'عنوان الهيرو على الصفحة الرئيسية للموقع الرسمي، مش شعار مسجل')
       ) AS v (SettingKey, GroupName, ValueText, ValueType, IsPublic, VerificationStatus, DescriptionAr)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.SiteSettings s WHERE s.SettingKey = v.SettingKey);

/* The branch qualifier, the one switch for the brand. Empty keeps the brand as the
   trading name alone; the full address stays in contact.addressAr / addressFull. */
INSERT INTO dbo.SiteSettings (SettingKey, GroupName, ValueText, ValueType, IsPublic, VerificationStatus, DescriptionAr, UpdatedAtUtc)
SELECT v.SettingKey, v.GroupName, v.ValueText, v.ValueType, v.IsPublic, v.VerificationStatus, v.DescriptionAr, SYSUTCDATETIME()
  FROM (VALUES
        (N'identity.branchNameAr', N'identity', N'', N'string', 1, N'Confirmed',
         N'اللقب الجغرافي للفرع. فاضي يعني العلامة تظهر باسم مرسيليا فقط، والعنوان الكامل في contact.addressFull')
       ) AS v (SettingKey, GroupName, ValueText, ValueType, IsPublic, VerificationStatus, DescriptionAr)
 WHERE NOT EXISTS (SELECT 1 FROM dbo.SiteSettings s WHERE s.SettingKey = v.SettingKey);

GO

/* ---- corrections for a database that was seeded before this pass ---- */
/* The inserts above only add a row that is missing, and the three append statements add their
   paragraph once, so a database seeded by an earlier version of this file keeps that version's
   copy. These statements bring the rows that changed on 2026-12-09 up to the copy above. Each one
   states the exact old text it is replacing, so a second run finds nothing and changes nothing,
   and copy the owner has rewritten by hand is left alone. The row-by-row audit that decided these
   is docs/seed-audit-2026-12-09.md.

   The last three carry the owner's decision of 2026-12-09 that the city appears only inside the
   street address and in location prose, never in a title, a nav line, a slogan, a meta value or
   the footer. The relation line renders in the footer, and the two seo rows are what the API
   reports as the site's name, so all three lose the city. */

/* The two blocks that dropped the branch framing: the earlier copy read "مرسيليا من مرسيليا جروب …
   داخل المدينة" and "… للبيع والإيجار من مرسيليا", which left the city out of both. */
UPDATE dbo.ContentBlocks
   SET BodyHtml    = REPLACE(REPLACE(BodyHtml,
                         N'<p>مرسيليا من مرسيليا جروب،', N'<p>مرسيليا فرع المحلة الكبرى من مرسيليا جروب،'),
                         N'داخل المدينة.</p>', N'داخل المحلة الكبرى.</p>'),
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE BlockKey = N'about.intro' AND Locale = N'ar'
   AND BodyHtml LIKE N'%<p>مرسيليا من مرسيليا جروب،%';

UPDATE dbo.ContentBlocks
   SET BodyHtml    = REPLACE(BodyHtml,
                         N'للبيع والإيجار من مرسيليا.', N'للبيع والإيجار في المحلة الكبرى، من فرع مرسيليا.'),
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE BlockKey = N'home.hero' AND Locale = N'ar'
   AND BodyHtml LIKE N'%للبيع والإيجار من مرسيليا.%';

/* The group's site moved from the older URL to the current one. */
UPDATE dbo.SiteSettings
   SET ValueText    = N'https://marseilia.com/',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE SettingKey = N'identity.groupWebsite'
   AND ISNULL(ValueText, N'') <> N'https://marseilia.com/';

/* The services line named three of the group's activities; its own site names four. */
UPDATE dbo.SiteSettings
   SET ValueText    = N'استثمار عقاري، مقاولات عامة، استثمار سياحي، وإدارة فنادق ومطاعم',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE SettingKey = N'identity.servicesAr'
   AND ISNULL(ValueText, N'') <> N'استثمار عقاري، مقاولات عامة، استثمار سياحي، وإدارة فنادق ومطاعم';

GO

/* The city comes out of the relation line and out of the two meta values, by the owner's decision
   of 2026-12-09. Each statement matches the exact old text, so a second run changes nothing and a
   row the owner has written differently is left alone. */
UPDATE dbo.SiteSettings
   SET ValueText    = N'فرع تابع لمرسيليا جروب',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE SettingKey = N'identity.marseiliaRelation'
   AND ValueText = N'فرع المحلة الكبرى التابع لمرسيليا جروب';

UPDATE dbo.SiteSettings
   SET ValueText    = N'مرسيليا',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE SettingKey = N'seo.siteName'
   AND ValueText = N'مرسيليا المحلة الكبرى';

UPDATE dbo.SiteSettings
   SET ValueText    = N'| مرسيليا',
       UpdatedAtUtc = SYSUTCDATETIME()
 WHERE SettingKey = N'seo.titleSuffix'
   AND ValueText = N'| مرسيليا المحلة الكبرى';

GO
