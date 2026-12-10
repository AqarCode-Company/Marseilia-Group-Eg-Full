/**
 * The English wording of every literal the public site carries in Arabic.
 *
 * Keyed by the Arabic string itself, so a template still reads in Arabic and the dictionary is the
 * one place that says what it is in English. A literal with no entry falls back to Arabic, which is
 * deliberate: an untranslated line shows up in review instead of turning into a blank or a key.
 *
 * Kept in step with the review sheet he approved; anything added here is provisional until it is in
 * that sheet.
 */
export const ENGLISH: Record<string, string> = {
  // ---- brand and navigation ----
  مرسيليا: 'Marseilia',
  'الصفحة الرئيسية': 'Home page',
  العقارات: 'Properties',
  المشروعات: 'Projects',
  خدماتنا: 'Services',
  'اعرض عقارك': 'List your property',
  'عن مرسيليا': 'About Marseilia',
  'تواصل معنا': 'Contact us',
  'التنقل الرئيسي': 'Main navigation',
  'التنقل على الموبايل': 'Mobile navigation',
  القائمة: 'Menu',
  'صفحات الموقع': 'Site pages',
  تواصل: 'Contact',
  قانوني: 'Legal',
  'روابط الموقع': 'Site links',
  'سياسة الخصوصية': 'Privacy policy',
  'الشروط والأحكام': 'Terms and conditions',

  // ---- header actions ----
  'اطلب عقار': 'Request a property',
  ابحث: 'Search',
  'ابحث في العقارات': 'Search properties',
  'البحث في العقارات': 'Search properties',
  'إغلاق البحث': 'Close search',
  'بتدور على إيه؟': 'What are you looking for?',
  'مثال: شقة ٣ غرف في شارع الإنتاج': 'Example: a three-bedroom flat on El-Entag Street',
  'عقارات للبيع': 'Properties for sale',
  'عقارات للإيجار': 'Properties to rent',
  'أو كلم الفرع على طول': 'Or call the branch directly',
  'الوضع الفاتح': 'Light mode',
  'الوضع الداكن': 'Dark mode',
  'تسجيل الدخول أو حساب جديد': 'Sign in or create an account',
  حسابي: 'My account',
  'تسجيل الدخول': 'Sign in',
  'الخط الساخن': 'Hotline',

  // ---- home ----
  المكتب: 'The office',
  'بلس كود': 'Plus code',
  'العنوان وإزاي توصل': 'Address and directions',
  'تواصل مباشر': 'Talk to us directly',
  موبايل: 'Mobile',
  أرضي: 'Landline',
  واتساب: 'WhatsApp',
  'المشروع المرتبط': 'Linked project',
  'نشاط المكتب': 'What the office does',
  'بيع وتأجير ووساطة عقارية.': 'Sales, lettings and property brokerage.',
  'موقع مرسيليا جروب': 'Marseilia Group website',
  المجموعة: 'The group',
  'لماذا مرسيليا': 'Why Marseilia',
  'من مشروعات المجموعة': "From the group's projects",
  'مشروعات المجموعة': 'Group projects',
  'كل المشروعات': 'All projects',
  التالي: 'Next',
  السابق: 'Previous',
  'أحدث العقارات': 'Latest properties',
  'آخر ما نزل على الموقع.': 'The most recent on the site.',
  'كل العقارات': 'All properties',
  'القائمة بتتحدث كل أسبوع': 'The list is updated every week',
  'مفيش عقارات منشورة على الموقع في اللحظة دي. سيب طلبك بالتفاصيل اللي بتدور عليها، وهنكلمك أول ما ينزل المناسب بدل ما تلف على إعلانات قديمة.':
    'No properties are published on the site right now. Send us what you are looking for, in as much detail as you have, and we will call you as soon as something fits instead of leaving you to trawl old adverts.',
  كلمنا: 'Talk to us',
  'فريق الفرع بيرد على أسئلتك عن أي عقار، من أول سؤال لحد المعاينة.':
    'The branch team answers your questions about any property, from the first question to the viewing.',
  'صفحة التواصل': 'Contact page',
  'عقار تعرفه، بسعر مكتوب، وكود تقدر ترجعله.':
    'A property you know, a price in writing, and a code you can come back to.',
  '<p>شقق وفيلات ومحلات للبيع والإيجار من مرسيليا. كل عقار بكود مرجعي، وكل سعر مكتوب أو مكتوب إنه عند الطلب.</p>':
    '<p>Apartments, villas and shops for sale and for rent from Marseilia. Every property carries a reference code, and every price is either stated or marked as available on request.</p>',
  'عقارات للبيع والإيجار': 'Properties for sale and to rent',
  'شقق وفيلات ومحلات للبيع والإيجار مع كود مرجعي لكل عقار.':
    'Apartments, villas and shops for sale and to rent, with a reference code for every property.',
  'مرسيليا بيتش ٥': 'Marseilia Beach 5',
  آلاف: 'thousand',

  // ---- shared pieces ----
  'مفيش نتائج': 'No results',
  'جرّب تغيير الفلاتر أو تواصل معنا وهنساعدك تلاقي اللي بتدور عليه.':
    'Try different filters, or talk to us and we will help you find what you are after.',
  'تواصل واتساب': 'Message on WhatsApp',
  مؤكد: 'Confirmed',
  مرجح: 'Probable',
  مرصود: 'Observed',
  'غير مؤكد': 'Unverified',
  'بيانات متطابقة من أكتر من مصدر عام، وفي انتظار تأكيد المالك.':
    'Details agree across more than one public source, and are waiting on the owner to confirm them.',
  'مرصودة من مصدر عام واحد.': 'Observed in a single public source.',
  'غير مؤكدة، ولا تُنشر قبل التأكيد.': 'Unconfirmed, and not published before it is confirmed.',
  'البيانات مؤكدة': 'Details confirmed',
  'البيانات مرجحة': 'Details probable',
  'البيانات مرصودة': 'Details observed',
  'البيانات غير مؤكدة': 'Details unconfirmed',
  'الصفحة مش موجودة': 'This page does not exist',
  'يمكن العقار اتشال أو اللينك قديم.': 'The property may have been taken down, or the link is old.',
  'شوف العقارات المتاحة': 'See the properties available',

  // ---- properties list ----
  'العقارات المتاحة': 'Properties available',
  'الفلاتر بتتحفظ في اللينك، فتقدر تبعته لحد زي ما هو.':
    'The filters are kept in the link, so you can send it to someone exactly as it is.',
  الفلاتر: 'Filters',
  النوع: 'Type',
  'ابحث بكلمة': 'Search by keyword',
  'شارع، نوع، وصف': 'Street, type, description',
  'أقل سعر': 'Lowest price',
  'أعلى سعر': 'Highest price',
  'امسح الفلاتر': 'Clear the filters',
  'بنجيب النتائج...': 'Getting the results...',
  عقار: 'properties',
  الترتيب: 'Sort',
  'صفحات النتائج': 'Result pages',
  صفحة: 'Page',
  من: 'of',
  'مفيش نتائج بالفلاتر دي': 'Nothing matches these filters',
  'سيب طلبك وهنكلمك': 'Leave your request and we will call you',
  الكل: 'All',
  للبيع: 'For sale',
  للإيجار: 'To rent',
  الأحدث: 'Newest',
  'السعر من الأقل': 'Price, lowest first',
  'السعر من الأعلى': 'Price, highest first',
  'المساحة الأكبر': 'Largest area',
  'ابحث في العقارات المتاحة بالسعر والمساحة وعدد الغرف.':
    'Search the properties available by price, area and number of bedrooms.',

  // ---- property card and detail ----
  كود: 'Code',
  'صورة توضيحية': 'Illustrative image',
  حمام: 'bathrooms',
  شقة: 'Apartment',
  فيلا: 'Villa',
  'تاون هاوس': 'Townhouse',
  دوبلكس: 'Duplex',
  عمارة: 'Building',
  تجاري: 'Commercial',
  'مكتب إداري': 'Office',
  محل: 'Shop',
  أرض: 'Land',
  شاليه: 'Chalet',
  أخرى: 'Other',
  'مسار التنقل': 'Breadcrumb',
  الرئيسية: 'Home',
  'لا توجد صور بعد': 'No photographs yet',
  المساحة: 'Area',
  الغرف: 'Bedrooms',
  الحمامات: 'Bathrooms',
  الدور: 'Floor',
  السعر: 'Price',
  'الكود المرجعي': 'Reference code',
  'اسأل عن العقار واتساب': 'Ask about this property on WhatsApp',
  'ابعت طلب معاينة': 'Send a viewing request',
  'قبل ما تعاين': 'Before you view',
  'الموقع على الخريطة يحدد الشارع فقط، مش رقم العمارة، حفاظاً على خصوصية المالك.':
    'The map marks the street only, not the building number, to keep the owner private.',
  'الكود المرجعي هو اللي بيتم عليه أي كلام بينا وبينك.':
    'The reference code is what everything between us and you is tied to.',

  // ---- request a property ----
  'قوللنا بتدور على إيه بالظبط، وهنكلمك بالمتاح اللي يناسب. لو مستعجل، واتساب أسرع.':
    'Tell us exactly what you are after and we will call you with what fits. If you are in a hurry, WhatsApp is faster.',
  'اللي بيحصل بعد الإرسال': 'What happens after you send',
  '١. بنسجل الطلب برقم مرجعي.': '1. We log the request under a reference number.',
  '٢. مسؤول واحد بيتواصل معاك على الرقم اللي كتبته.':
    '2. One person from the office calls you on the number you gave.',
  '٣. لو مفيش مناسب، بنقولك بصراحة بدل ما نضيع وقتك.':
    '3. If nothing fits, we tell you plainly instead of wasting your time.',
  تم: 'Done',
  'رقم الطلب': 'Request number',
  'بخصوص العقار كود': 'About the property with code',
  'رقم الموبايل': 'Mobile number',
  مطلوب: 'required',
  الاسم: 'Name',
  'بتبحث عن': 'You are looking to',
  شراء: 'Buy',
  إيجار: 'Rent',
  'ميزانية من': 'Budget from',
  لحد: 'up to',
  'موافق إن المكتب يتواصل معايا على الرقم ده.':
    'I agree that the office may contact me on this number.',
  'لازم توافق على التواصل قبل الإرسال.': 'You have to agree to be contacted before sending.',
  'بنرسل...': 'Sending...',
  'ابعت الطلب': 'Send the request',
  'تعذر إرسال الطلب. جرّب تاني.': 'The request could not be sent. Try again.',

  // ---- the group's project photographs ----
  'مرسيليا بيتش ٥، من صور المجموعة': "Marseilia Beach 5, from the group's photographs",
  'حياة مرسيليا، من صور المجموعة': "Hayat Marseilia, from the group's photographs",
  'حياة مرسيليا': 'Hayat Marseilia',

  // ---- list your property ----
  'اعرض عقارك للبيع أو الإيجار': 'List your property for sale or to rent',
  'ابعت بيانات أساسية، وهنكلمك في نفس يوم العمل. العرض نفسه بدون رسوم، والعمولة بتتفق كتابةً قبل أي معاينة جدية.':
    'Send the basics and we will call you the same working day. Listing costs nothing, and the commission is agreed in writing before any serious viewing.',
  'كلمنا واتساب بدل الفورم': 'Message us on WhatsApp instead of the form',
  'وصلنا طلبك': 'We have your request',
  'بيانات العقار': 'Property details',
  'مثال: شقة ١٢٠ متر، شارع الإنتاج، الدور الثالث.':
    'Example: a 120 square metre flat, El-Entag Street, third floor.',
  'موافق إن المكتب يتواصل معايا على الرقم ده بخصوص العرض.':
    'I agree that the office may contact me on this number about the listing.',
  'ابعت العرض': 'Send the listing',

  // ---- account modal ----
  'حساب جديد': 'New account',
  إغلاق: 'Close',
  أهلاً: 'Hello',
  'إنت مسجل دخول بحسابك على الموقع.': 'You are signed in to the site.',
  'اتفرج على العقارات': 'Look at the properties',
  خروج: 'Sign out',
  'الاسم بالكامل': 'Full name',
  الإيميل: 'Email',
  الموبايل: 'Mobile',
  'كلمة السر': 'Password',
  'لحظة...': 'One moment...',
  دخول: 'Sign in',
  'اعمل حساب': 'Create an account',
  'راجع الحقول اللي تحت': 'Check the fields below',
  'حصل خطأ، جرّب تاني': 'Something went wrong. Try again.',

  // ---- contact ----
  'أرضي ثانٍ': 'Second landline',
  الموقع: 'Location',
  العنوان: 'Address',
  'مواعيد العمل': 'Opening hours',
  'افتح في خرائط جوجل': 'Open in Google Maps',
  'افتح الخريطة': 'Open the map',
  'إزاي توصل': 'How to get there',
  'المكتب في الدور الأول فوق البنك العربي الأفريقي الدولي، على شارع شكري القواتلي. لو جاي بالعربية، نزّل عند البنك واطلع الدور الأول.':
    'The office is on the first floor above the Arab African International Bank, on Shoukry El-Kawatly Street. If you come by car, stop at the bank and go up to the first floor.',
  'موقع المجموعة': "The group's website",
  '<p>المكالمة أسرع من الفورم لو مستعجل. المكتب مفتوح من الأحد للخميس.</p>':
    '<p>A call is faster than the form if you are in a hurry. The office is open Sunday to Thursday.</p>',

  // ---- services ----
  'اسأل عن المشروع': 'Ask about the project',
  '<p>بنشتغل على تلات حاجات، وكل واحدة ليها خطوات واضحة ومسؤول واحد.</p>':
    'We work on three things, and each one has clear steps and a single person responsible for it.',
  '<p>بنشتغل على أربع حاجات، وكل واحدة ليها خطوات واضحة ومسؤول واحد.</p>':
    '<p>We work on four things, and each one has clear steps and a single person responsible for it.</p>',
  'بيع عقار': 'Selling a property',
  'تسعير مبني على صفقات فعلية في نفس الشارع، وصور ومعاينة منظمة، ومتابعة لحد العقد.':
    'Pricing built on real deals on the same street, proper photographs and viewings, and follow-through to the contract.',
  'شراء عقار': 'Buying a property',
  'قائمة قصيرة تناسب ميزانيتك فعلاً، وفحص ورقي للعقار قبل أي جدية.':
    'A short list that actually fits your budget, and a paperwork check on the property before anything gets serious.',
  تأجير: 'Renting',
  'إيجار سكني وتجاري، بعقد موثق ومتابعة تحصيل لو العميل طلب.':
    'Residential and commercial lettings, with a registered contract and rent collection if the client asks for it.',
  'إدارة أملاك': 'Property management',
  'متابعة إيجارات وصيانة وتقارير شهرية للمالك، بمصاريف موافَق عليها مقدماً.':
    'Rent follow-up, maintenance and a monthly report for the owner, with costs agreed in advance.',

  // ---- project detail ----
  'تفاصيل المشروع': 'Project details',
  'بيانات المشروع مش منشورة لحد ما تتأكد من المالك. لو مهتم بمشروع معين، ابعتلنا اسمه وهنرجعلك بالمتاح فعلاً.':
    'The project details are not published until they are confirmed with the owner. If a particular project interests you, send us its name and we will come back with what is actually available.',
  'اطلب تفاصيل مشروع': 'Ask for project details',

  // ---- privacy ----
  'بنجمع أقل بيانات ممكنة: رقم الموبايل، والاسم لو كتبته، ووصف اللي بتدور عليه.':
    'We collect as little as we can: your mobile number, your name if you give it, and a description of what you are looking for.',
  'بنستخدمها لغرض واحد: إننا نتواصل معاك بخصوص طلبك. مش بنبيعها ومش بنبعت رسائل تسويق من غير موافقة.':
    'We use it for one thing: to contact you about your request. We do not sell it and we do not send marketing without your consent.',
  'الطلب بيتسجل برقم مرجعي، وتقدر تطلب مسحه في أي وقت بالتواصل معانا.':
    'The request is logged under a reference number, and you can ask us to delete it at any time by contacting us.',
  'الصياغة النهائية بتراجع مع مستشار قانوني قبل الإطلاق. النسخة دي مبدئية ومكتوبة بلغة واضحة عن قصد.':
    'The final wording is reviewed with a legal adviser before launch. This version is a draft, written in plain language on purpose.',

  // ---- terms ----
  'بيانات العقارات معروضة بغرض التعريف، وبتتأكد في المعاينة. المساحات والأسعار بتراجع قبل التعاقد.':
    'Property details are published for information and are confirmed at the viewing. Areas and prices are checked before any contract.',
  'السعر المكتوب "عند الطلب" معناه إن المالك مش عايز ينشر رقم، وبيتعرف في المكالمة.':
    'A price marked "on request" means the owner does not want to publish a figure, and it is given over the phone.',
  'الموقع على الخريطة تقريبي عند الشارع، ومش بديل عن المعاينة.':
    'The map location is approximate, at street level, and is no substitute for a viewing.',
  'الصياغة النهائية بتراجع مع مستشار قانوني قبل الإطلاق.':
    'The final wording is reviewed with a legal adviser before launch.',
  'مرسيليا جروب': 'Marseilia Group',
  // ---- about ----
  'علاقة المكتب بالمجموعة': 'The office and the group',
  التصنيف: 'Category',
  'نشاط المجموعة': "The group's activity",
  'مشروعات وشركات وفروع مرسيليا جروب': "Marseilia Group's projects, companies and branches",
  فرع: 'Branch',
  'شارع شكري القواتلي، فوق البنك العربي الأفريقي الدولي':
    'Shoukry El-Kawatly Street, above the Arab African International Bank',
  'مدى تأكيد البيانات': 'Confirmation status',
  'بيانات التواصل من مصادر عامة، وفي انتظار تأكيد المالك على الأرقام والمواعيد.':
    'The contact details come from public sources and are waiting on the owner to confirm the numbers and the opening hours.',
  'كلمنا للتصحيح': 'Tell us and we will correct it',
  '<p>مرسيليا من مرسيليا جروب. بنشتغل في بيع وتأجير الشقق والفيلات والمحلات.</p>':
    '<p>Marseilia is part of Marseilia Group. We sell and let apartments, villas and shops.</p>',
  // ---- projects and group pages, added with the full page pass ----
  'صفحة المجموعة': 'The group page',
  'الحوكمة وعلاقات المستثمرين': 'Governance and investor relations',
  'القوائم المالية والحوكمة بتتنشر على موقع المجموعة الرسمي، والموقع ده بيلينك ليها وبيحفظش نسخة منها.':
    "The financial statements and the governance material are published on the group's official site; this site links to them and keeps no copy of them.",
  'الحوكمة والقوائم المالية على موقع المجموعة': 'Governance and financial statements on the group site',
  'علاقات المستثمرين على موقع المجموعة': 'Investor relations on the group site',
  'المشروعات المنشورة على الموقع الرسمي لمجموعة مرسيليا. دي مشروعات المجموعة، ومكتبنا فرع تابع لمرسيليا جروب، ومش واحد من الفروع المذكورة في القائمة.':
    "The projects published on the group's own site. These are the group's projects; our office is a branch of Marseilia Group and is not one of the branches listed there.",
  'قائمة المشروعات الكاملة تحت التأكيد': 'The full project list is still being confirmed',
  'أسماء المشروعات وأسعارها على صفحات المجموعة بتتحدث من عندهم. اللي فوق صور منشورة على موقع المجموعة، والتفاصيل الرسمية بنرجعها لموقعهم.':
    'Project names and prices on the group pages are updated by the group itself. The pictures above are published on the group site; the official details link back to it.',
  'المشروعات والفروع المنشورة على الموقع الرسمي لمجموعة مرسيليا. فرعنا تابع لمرسيليا جروب، ومش واحد من الفروع المذكورة في القائمة.':
    "The projects and branches published on the group's own site. Our branch belongs to the group and is not one of the branches listed there.",
  'بيانات المجموعة بتتحدث من لوحة التحكم.': 'Group details are updated from the dashboard.',
  'كلم الفرع': 'Call the branch',
  'عن الفرع': 'About the branch',
  // ---- data-driven labels: property types, units, verification ----
  'السعر عند الطلب': 'Price on request',
  'ج.م': 'EGP',
  'م²': 'm²',
  'مليون ج.م': 'million EGP',
  'ألف ج.م': 'k EGP',
  'المساحة غير محددة': 'Area not specified',
  شهرياً: 'monthly',
  سنوياً: 'yearly',
  'كل ٣ شهور': 'every 3 months',
  استوديو: 'Studio',
  'غرفة واحدة': '1 bedroom',
  غرف: 'bedrooms',
  'حمام واحد': '1 bathroom',

  // ---- branches, projects and news ----
  'فروع المجموعة': 'Group branches',
  'فروع مجموعة مرسيليا زي ما هي منشورة على موقعها الرسمي. دي فروع المجموعة، والمكتب اللي فوق هو اللي بيخدم العملاء هنا.':
    "Marseilia Group branches as published on the group's official site. These are the group's branches; the office above is the one that serves customers here.",
  فاكس: 'Fax',
  'الموقع على الخريطة': 'Location on the map',
  'قائمة المشروعات': 'Project list',
  'عن المشروع': 'About the project',
  المطور: 'Developer',
  التسليم: 'Delivery',
  'مهتم بالمشروع؟': 'Interested in the project?',
  'ابعتلنا اسم المشروع وهنرجعلك بالوحدات المتاحة والأسعار من المكتب.':
    'Send us the project name and we will come back with the units available and prices from the office.',
  'اطلب تفاصيل المشروع': 'Request project details',
  'قبل ما تسأل': 'Before you ask',
  'المشروع ده من مشروعات المجموعة المنشورة على موقعها، ومكتبنا فرع تابع لمرسيليا جروب.':
    "This project is one of the group's projects published on its site, and this office is a branch of the group.",
  'الأسعار والوحدات المتاحة بتتأكد من المكتب قبل أي حجز.':
    'Prices and available units are confirmed by the office before any reservation.',
  'المجموعة بتعرض المشروع ده على موقعها، ومكتبنا مابينشرش تفاصيل زيادة عنه لحد ما يتأكد منها. لو مهتم، ابعتلنا وهنرجعلك بالمتاح.':
    'The group presents this project on its own site, and this office publishes no further details about it until they are confirmed. If you are interested, write to us and we will come back with what is available.',
  'بنجهّز تفاصيل المشروع...': 'Preparing the project details...',
  'المشروع ده مش منشور عندنا. لو مهتم بمشروع معين، ابعتلنا اسمه وهنرجعلك بالمتاح فعلاً.':
    'This project is not published here. If you are interested in a particular project, send us its name and we will come back with what is actually available.',
  'أسماء المشروعات وأسعارها على صفحات المجموعة بتتحدّث من عندهم. اللي فوق صور منشورة على موقع المجموعة، والتفاصيل الرسمية بنرجعها لموقعهم.':
    'Project names and prices are updated on the group pages. The pictures above are published on the group site, and the official details are theirs to publish.',
  الأخبار: 'News',
  'آخر المستجدات': 'Latest news',
  'أخبار مجموعة مرسيليا زي ما هي منشورة على موقعها، بتاريخ نشرها الأصلي، ومصدر كل خبر مذكور معاه.':
    'Marseilia Group news as published on the group site, with the original publication date and the source of each story.',
  'مفيش أخبار منشورة عندنا': 'No news published here',
  'أخبار المجموعة بتنزل على موقعهم الأول. لما ننشر خبر هنا، هتلاقيه في الصفحة دي بتاريخه ومصدره.':
    'The group posts its news on its own site first. When we publish a story here, it appears on this page with its date and its source.',
  'عن الخبر ده': 'About this story',
  'الخبر منشور على موقع مجموعة مرسيليا، والصياغة بتاعتهم. التاريخ اللي فوق هو تاريخ النشر الأصلي.':
    'This story is published on the Marseilia Group site and the wording is theirs. The date above is the original publication date.',
  'الخبر على موقع المجموعة': 'The story on the group site',
  'الخبر منشور على موقع مجموعة مرسيليا': 'This story is published on the Marseilia Group site',
  'اقرأ الخبر على موقع المجموعة': "Read it on the group's site",
  'بنجهّز الخبر...': 'Preparing the story...',
  'الخبر مش موجود': 'Story not found',
  'الخبر ده مش منشور عندنا. الأخبار المنشورة كلها في صفحة الأخبار.':
    'This story is not published here. Every published story is on the news page.',
  'كل الأخبار': 'All news',
  // ---- the error path every form shares ----
  'تعذر الاتصال بالسيرفر. جرّب تاني بعد لحظة.':
    'We could not reach the server. Try again in a moment.',
  'البيانات المرسلة غير صحيحة.': 'The details sent are not valid.',
  'الجلسة انتهت. سجّل الدخول من جديد.': 'Your session has ended. Sign in again.',
  'مالكش صلاحية للحركة دي.': 'You do not have permission for that.',
  'الصفحة أو العقار مش موجود.': 'That page or property is not there.',
  'حصل تعارض مع تعديل تاني. حدّث الصفحة.': 'That clashed with another change. Refresh the page.',
  'فيه حقول محتاجة تصحيح.': 'Some fields need correcting.',
  'محاولات كتير في وقت قصير. استنى دقيقة.': 'Too many attempts in a short time. Wait a minute.',
  'حصل خطأ عندنا. جرّب تاني، ولو تكرر ابعتلنا رقم التتبع.':
    'Something failed on our side. Try again, and if it repeats send us the tracking number.',
  'حصل خطأ غير متوقع.': 'Something unexpected went wrong.',
  // ---- achievements ----
  إنجازاتنا: 'Our record',
  'مشروعات المجموعة المنجزة': 'Projects the group has delivered',
  'المشروعات اللي المجموعة بتعرضها في قسم إنجازاتها، بأسمائها ووصفها زي ما هي منشورة عندهم، ومن غير صور لحد ما ناخد إذن استخدام العلامات.':
    'The projects the group presents in its achievements section, with the names and descriptions exactly as published there, and without images until we are given permission to use the marks.',
  'القائمة لسه بتتجمّع': 'This list is still being assembled',
  'بنراجع بنود قسم الإنجازات على موقع المجموعة بند بند، وهننشرها هنا بأسمائها ومصدرها.':
    'We are going through the achievements section on the group site item by item, and will publish them here with their names and their source.',
  'على موقع المجموعة': 'On the group site',
  مشروع: 'Project',
  مول: 'Mall',
  علامة: 'Brand',
  'غير مصنف': 'Unclassified',
  // ---- marseilia.com home & footer sections ----
  'اكتشف المزيد': 'Scroll down',
  'مجموعة شركات مرسيليا': 'Marseilia Group',
  أضفنا: 'We Added',
  الابتكار: 'Innovation',
  'إلى التزامنا.': 'to Our Commitment.',
  'بدأت رحلتنا بالتزام راسخ نحو التميز، وتطورنا باستمرار لنمزج الابتكار في كل تفاصيل مشروعاتنا مع التركيز على القيمة الاستثمارية الدقيقة والجودة التي لا تقبل المساومة.':
    'Our journey began with a commitment to excellence. We have consistently evolved, infusing innovation into our unwavering commitment. Our focus lies in delivering precise investment value details and uncompromising quality.',
  'استكشف ابتكاراتنا': 'Explore Our Innovation',
  فروع: 'Branches',
  'سنة خبرة': 'Years . Experience',
  'إجمالي الاستثمارات': 'Tot. Investment Value',
  'محفظة الأراضي': 'Land Bank',
  عائلة: 'Growing Families',
  'نعبّر عن': 'Expressing Our',
  نجاح: 'Success',
  مشروعاتنا: 'Projects',
  'عرض المشروعات الحالية': 'View Current Projects',
  'الساحل الشمالي': 'North Coast',
  'العاصمة الإدارية الجديدة': 'New Capital - Cairo',
  'جولدن يارد': 'Golden Yard',
  الإسكندرية: 'Alexandria',
  'حمامات سباحة': 'Swimming Pool',
  'نهر صناعي': 'Lazy River',
  'شاطئ خاص': 'Private Beach',
  مسجد: 'Mosque',
  سينما: 'Cinema',
  'منطقة أطفال': 'Kids Area',
  'نادي رياضي': 'Sports Club',
  'مول تجاري': 'Shopping Mall',
  'أمن وحراسة': 'Security and safety',
  'خدمات صيانة': 'Maintenance services',
  'عرض المشروع': 'View Projects',
  'اطلب اتصال': 'Request Call',
  سجل: 'Our',
  'كل الإنجازات': 'All Achievements',
  'مرسيليا فلورنس': 'Marseilia Florence',
  'بلو باي آسيا': 'Bluebay Asia',
  'مرسيليا لاند': 'Marseilia Land',
  'رأس الحكمة': 'Ras El Hekma',
  السخنة: 'Ain Sokhna',
  العلمين: 'Alamein',
  'العاصمة الإدارية': 'New Capital',
  'ماذا يحدث في': "What's Happening At",
  معنا: 'Us',
  'الاسم الأول': 'First Name',
  'الاسم الأخير': 'Last Name',
  'البريد الإلكتروني': 'Email',
  إرسال: 'Send',
  'جاري الإرسال...': 'Sending...',
  'تم استلام رسالتك بنجاح، سيتواصل معك فريق مرسيليا قريباً.':
    'Your message has been received. Our Marseilia team will contact you shortly.',
  'احصل على الأخبار والتحديثات': 'GET NEWS & UPDATES',
  'حول كيف نصنع مستقبلاً جديداً.': 'On How We Are Shaping A New Future.',
  اشترك: 'Subscribe',
  'تم الاشتراك بنجاح': 'Subscribed successfully',
};
