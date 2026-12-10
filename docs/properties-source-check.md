# Properties: what the group actually publishes

Checked 2026-12-10, before writing a single property row. The question was whether the group's own
pages carry enough unit-level facts to build listings from. They do not carry any.

## Result

**No property record can be written from the group's published material without inventing the
unit.** Its site publishes projects, not units: no unit type, no unit area, no bedroom or bathroom
count, no price, no payment plan, no delivery date, and no unit count. The one number a page puts on
a unit is the project's own plot area in feddans or square metres, which is not a listing.

So nothing was seeded into `dbo.Properties`. The projects themselves were completed with the place
each page states, in `20261210001638_GroupProjectLocations`.

## What was checked

| Source | What it holds |
| --- | --- |
| https://marseilia.com/ar/project/&lt;slug&gt;/ , 11 pages | Description, location line, project area, facilities |
| https://marseilia.com/ar/current-projects , /ar/achievements | Name plus a one-line location for each project |
| https://marseilia.com/ar/about , /ar/contact-us , / | Group figures, branches, hotline. No units |
| https://marseilia.com/wp-json/wp/v2/project (the site's own REST index, 12 items) | Title, slug, taxonomy, meta. The `acf` field is empty on every item, so no custom unit fields are exposed |
| https://marseiliagp.com/ (older site) | Company pages and news. No unit inventory |
| https://madentee.com/marseilia/ | The office's directory listing. Address, phones, hours. No inventory |

Every one of those pages was searched for the words that would carry a unit: متر، غرفة، سرير، سعر،
تقسيط، مقدم، تسليم، شاليه، فيلا، تاون هاوس، دوبلكس، نموذج. The only hits are facilities (حمامات
سباحة, شقق فندقية as a service), a plot area, and distances in kilometres.

## What each project page states

| Project | Location line on the page | Project-level figures | Unit-level facts |
| --- | --- | --- | --- |
| مرسيليا بيتش 5 (رأس الحكمة) | الكيلو 210 بالساحل الشمالي، بأكثر من ٥٠٠ متر مطلة على البحر | ١٤٠ فداناً, 13 facilities | none |
| حياة مرسيليا | تقاطع شارع مصطفى كامل مع الطريق الدولي الساحلي، الإسكندرية | نسبة المباني لا تتعدى ٦٠٪, 13 facilities | none |
| جولدن يارد | في قلب العاصمة الإدارية الجديدة | 8 facilities | none |
| فلورنس ميجا مول | جوه مرسيليا فلورنسا المنتزه، شارع الملك، الإسكندرية | هايبر ماركت، محلات، مطاعم، سينما، فندق | none |
| مرسيليا بوكيه | الكيلو 75 على طريق الإسكندرية - مطروح (no place name) | facilities | none |
| مرسيليا بيتش 4 (سيدي عبد الرحمن) | خليج سيدي عبد الرحمن، 124.5 كم غرب الإسكندرية، 24 كم غرب العلمين | 140 فداناً, facilities | none |
| مرسيليا فلورانس المنتزه | شارع الملك بجوار قصر وحدائق المنتزه، 3 دقائق من الكورنيش | facilities | none |
| مرسيليا لاند العلمين | الكيلو 107 على طريق الإسكندرية - مطروح، قلب العلمين | 159,600 م²، المساحات الخضراء 80% من المساحة, facilities | none |
| منتجع بلو باي آسيا (العين السخنة) | 140 كم من القاهرة عبر طريق القاهرة - العين السخنة | 58 فدانًا, facilities | none |
| منتجع مرسيليا علم الروم | مرسى مطروح، 290 كم غرب الإسكندرية و429 كم من القاهرة | facilities | none |
| مولات مرسيليا – الساحل الشمالي | مول لاند عند الكيلو 73، مول بيتش 3 عند الكيلو 71 | 881 و706 أسرة يخدمها المولان | none |

The photo galleries on those pages are named after model renders (Gusto, Odore, Tocco, Tono, Vista on
Beach 5), and the "النماذج" section is images only. A model name is not a unit: no page prints its
area, its rooms or its price.

## What a property record needs, and what is missing

`dbo.Properties` cannot be written honestly today:

| Column | Status |
| --- | --- |
| `TitleAr`, `Slug`, `ReferenceCode` | ours to write, and a title would have to name a unit that does not exist publicly |
| `PropertyTypeId` | **not null**. Every type in the table is a unit type (شقة، فيلا، شاليه، محل…), so choosing one asserts a unit type the source never states |
| `ListingType` | **not null**, and nothing published says anything is for sale or for rent |
| `LocationId` | the one column the pages support |
| `Price`, `AreaSqm`, `Bedrooms`, `Bathrooms`, `Floor`, `Finishing`, `DeliveryStatus` | all nullable, and all unknown |
| `PublishedAtUtc` | publishing is a claim that the office is offering something |

## Where the inventory has to come from

1. **The office's own stock.** The dashboard has the property editor and the API has
   `CreateProperty`; that is the intended route, and it keeps the record with the person who can
   answer for it.
2. **A list from the owner.** Given a sheet of units (type, area, bedrooms, price or price on
   request, delivery, address), a seed like `ProjectsSeed` can carry them with the office recorded
   as the source, which is what `SourceKind = 'owner'` is for.

What must not happen is a page of invented units: the section would look complete and every card
would be a claim the office cannot stand behind.

## One thing that needs a decision

The deployed database carries 11 property types (it has `land` and `chalet` as well), while the
repository seeds 8. A fresh database from the seed would therefore be missing أرض and شاليه, which
are exactly the two types a North Coast unit would need. That is a reference-data gap for whoever
owns the property-type seed, not something this change touches.
