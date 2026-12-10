# Project descriptions: what each page says, and what was written

Written 2026-12-10 from the eleven official project pages. Each description is the page's own
content in the office's voice: where the project is, what it is, its facilities, its distances and
its plot size where the page prints them. No price, no unit area, no bedroom count, no delivery
date, and nothing the page does not say.

## Where each description came from

| Project | Arabic page | English page | What the page gave |
| --- | --- | --- | --- |
| مولات مرسيليا – الساحل الشمالي | /ar/project/marseilia-malls-north-coast/ | /project/marseilia-malls-north-coast/ | Kilometre, frontage, families served, facilities |
| مرسيليا لاند العلمين | /ar/project/marseilia-land-el-alamein/ | /project/marseilia-land-el-alamein/ | 159,600 m², 80% green, km 107, facilities |
| مرسيليا فلورانس المنتزه | /ar/project/marseilia-florence-el-montazah/ | /project/marseilia-florence-el-montazah/ | El Malek Street, Montazah, 3 minutes from the Corniche, facilities |
| بلو باي آسيا – العين السخنة | /ar/project/bluebay-asia-elsokhna/ | /project/bluebay-asia-elsokhna/ | 58 acres, 140 km from Cairo, villas and chalets, facilities |
| منتجع مرسيليا علم الروم | /ar/project/marseilia-alam-el-roum-resort/ | /project/marseilia-alam-el-roum-resort/ | 290 km west of Alexandria, 429 km from Cairo, facilities |
| مرسيليا بوكيه | /ar/project/marseilia-bouquet/ | /project/marseilia-bouquet/ | km 75 on the Alexandria-Matrouh road, sea view, facilities |
| فلورنس ميجا مول | /ar/project/florence-mega-mall/ | /project/florence-mega-mall/ | Inside Florence El Montazah, El Malek Street, what is inside |
| مرسيليا بيتش 4 | /ar/project/marseilia-beach-4-sidi-abd-el-rahman/ | /project/marseilia-beach-4-sidi-abd-el-rahman/ | 140 acres, 124.5 km, airports, facilities |
| جولدن يارد | /ar/project/golden-yard/ | /project/golden-yard/ | Heart of the New Administrative Capital, facilities |
| حياة مرسيليا | /ar/project/hayat-marseilia/ | /project/hayat-marseilia/ | Mostafa Kamel junction, 60% building ratio, facilities |
| مرسيليا بيتش 5 | /ar/project/marseilia-beach-5-ras-el-hekma/ | /project/marseilia-beach-5-ras-el-hekma/ | 140 acres, km 210, 500+ m beachfront, facilities |

All addresses are on https://marseilia.com.

## Thin at source

- **جولدن يارد** is the thinnest. The Arabic page has one marketing paragraph and a location line,
  and no figure of any kind: no area, no distances, no phases. Its description is therefore two
  sentences and a facility list, and that is the whole truth available.
- **مرسيليا بوكيه** and **فلورانس ميجا مول** have location and facilities but no area and no
  distances.
- **مولات مرسيليا** repeats one paragraph under two headings: "مرسيليا لاند مول" and
  "مرسيليا بيتش 2 مول" carry identical text, both giving the 73rd km and 881 families, while the
  third heading (بيتش 3) gives the 71st km and 706 families. The description follows the English
  page, which ties the 73rd km to the Beach 2 frontage, and keeps the figures as printed. The
  duplicate heading is the page's, not ours; worth the owner's word if he wants it cleaned up.
- **مرسيليا بيتش 4** and **مرسيليا بيتش 5** both print 140 feddans, which is what their pages say.

## The English column

The site publishes an English page for every one of the eleven, so `DescriptionEn` is their copy,
not a translation. Two deliberate edits, both recorded here:

1. **Obvious typos corrected.** "Marselia Beach 5" became "Marseilia Beach 5", "satisfed" became
   "satisfied", "7lth km" became "71st km", and the missing punctuation in Golden Yard's single
   paragraph was added. No meaning changed.
2. **One sentence left out.** The Hayat Marseilia English page claims "the lowest down payment and
   the longest pay off period in Alexandria". A payment plan is a commercial promise this office
   cannot stand behind, and the Arabic page does not make it, so it is not published here. The
   English also called the units "apartments"; that clause went with the same sentence.

## What is deliberately absent

No price, no unit area, no bedroom or bathroom count, no delivery date, no payment plan, no unit
count, and no claim about construction progress. The two pages that name a unit kind (BlueBay and
Land El Alamein, both "فيلات وشاليهات") do so in their own words and the descriptions keep that
wording; nothing else here names a unit type.

## Where the source is recorded

`dbo.Projects` has no column for a source address, and this change does not add one. The source for
each row is written at the top of the migration that carries the text
(`20261210003142_ProjectDescriptions`) and in the table above, and the slug is the group's own
address for the project, so every row still resolves to its page.
