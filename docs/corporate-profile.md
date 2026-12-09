# Corporate profile: every claim, its source, and the copy to use

The group's own words about itself, checked one claim at a time against
https://marseilia.com/ar/about and https://marseilia.com/ar/, both read on 2026-12-09. Nothing
here is inferred. Where the official pages disagree with each other, the disagreement is written
down rather than resolved by choosing one.

## The claims

| Claim | What the official site says | What this application shows | Verdict |
| --- | --- | --- | --- |
| Years of experience | «على مدار أكثر من عشرين عاماً في مجال الاستثمار والتطوير العقاري» | `identity.groupExperienceAr`: «أكثر من ٢٠ عاماً في الاستثمار والتطوير العقاري», counted on the home page | Confirmed by the source |
| Number of projects | «طورت فيها مرسيليا أكثر من ٢٠ مشروع سياحي وسكني ومدن متكاملة» | `identity.groupProjectsCountAr`: «أكثر من ٢٠ مشروعاً سياحياً وسكنياً ومدناً متكاملة» | Confirmed by the source |
| Families housed | «احتضنت مشروعاتها أكثر من عشرة الآف آسرة» | `identity.groupFamiliesAr`: «أكثر من ١٠ آلاف أسرة في مشروعات المجموعة» | Confirmed by the source |
| Where the projects are | «بالساحل الشمالي ومطروح والإسكندرية والعين السخنة» | not stated as a list; the projects block carries each project's location | Confirmed, and narrower here |
| Slogan | «نشيد لنبني حياة» on the about page, «نشيّد لنبني حياة» on the home page | `identity.groupSloganAr` holds the about form, `identity.groupSloganAltAr` the home form, and `/group` prints the home form | The source disagrees with itself. Both forms are stored as published; the owner should say which is official |
| Vision | «الرؤية ليست مجرد خطط مرسومة…» | `about.intro` carries it, labelled رؤية المجموعة | Confirmed |
| Mission | «نلتزم بتقديم تجربة استثمارية متكاملة…» | `about.intro` carries it, labelled رسالة المجموعة | Confirmed |
| Why Marseilia | Three points: «موقع ثقة آلاف العملاء», «مجموعة واسعة من العقارات», «التسهيلات التمويلية» | `home.why` block, rendered on `/` and `/about` | Confirmed |
| Legal form | Footer: «مرسيليا للاستثمار العقاري تأسست كشركة مساهمة مصرية», and the English footer: «Marseilia Real Estate Investment S.A.E» | `identity.groupNameAr` and the relation setting | Confirmed |
| Total investment value | The home page has a counter labelled «قيمة استثمارية إجمالية» with «مليار جنيه» beside it and **no value in the served HTML** | not published | Unverifiable: the number animates in the browser. Do not print a figure |
| Developed land | Counter labelled «من الأراضي المطورة» with «مليون متر مربع» and no value | not published | Unverifiable, same reason |
| Branch count | Counter labelled «فروع» with no value | the branches are listed by name instead of counted | Unverifiable as a number; the list is the honest form |
| Portfolio | Counter labelled «محفظة» with no value | not published | Unverifiable |
| The 19071 hotline | In the header of every page of the official site | `contact.hotline`, shown as the office's number | Confirmed as the group's number. It is not a line that rings only in the office, and the contact page should not imply that it is |
| The office is one of the group's branches | The official contact page lists Alexandria, Misr El Gedida, Sheikh Zayed, Altagamo3 and Jeddah. El Mahalla is not among them | the relation setting says the office is a branch of the group, and every group block says the office is not one of the listed branches | Confirmed by the owner, not by the group's site. Keep the distinction visible |
| Board of directors, social responsibility | Both are menu items on the about page | nothing | Officially published, not implemented here |

## The copy to use

These are the strings the application should carry, taken from the source with the wording kept
and only the framing added. They are already what the seed holds; this section is the record of
why.

**About, opening paragraph (`about.intro`, corporate scope).** The group's paragraph as published,
followed by the vision and the mission under their own headings:

- رؤية المجموعة: «الرؤية ليست مجرد خطط مرسومة، بل قدرة على تشكيل مستقبل يعكس طموحات الأفراد
  والمجتمعات. في مجموعة شركات مرسيليا، نعتمد على نهج يجمع بين الإبداع، الدقة، والاستدامة، لتقديم
  مشروعات لا تلبّي احتياجات اليوم فحسب، بل تؤسس لمعايير الغد.»
- رسالة المجموعة: «نلتزم بتقديم تجربة استثمارية متكاملة، حيث تمتزج الجودة بسرعة التنفيذ، والتخطيط
  المدروس بالتصميم الراقي. رؤيتنا تتخطى فكرة البناء، لتصنع أسلوب حياة يواكب التطلعات، ويرسّخ مكانة
  مصر كنموذج متقدم في التطوير العمراني.»

**Why Marseilia (`home.why`, corporate scope).** The three points as published, with the group's
own headings:

- موقع ثقة آلاف العملاء: «نحن نؤمن بالمجتمع ونرغب دائماً في مد يد العون لك وللآخرين. نحن ملتزمون
  بخدمة عملائنا.»
- مجموعة واسعة من العقارات: «تقديم جميع معلومات المشروعات العقارية بشفافية ووضوح.»
- التسهيلات التمويلية: «نقدم أفضل الخصومات والتسهيلات التمويلية داخل سوق العقارات.»

**Group identity.** Name «مرسيليا جروب», slogan «نشيّد لنبني حياة» as the home page prints it,
with the about form stored beside it, and the three figures above. Nothing else.

## What to change

1. **Set the verification status honestly.** The three figures and the two slogan forms are
   published by the group, so they are `Confirmed` against the source. The relation to the group
   and the office's own identity stay whatever the owner has confirmed, which is a different
   question from what the group publishes.
2. **Never print the four unverifiable counters.** No figure for investment value, land, branch
   count or portfolio. A hidden block is correct; a zero is a false claim.
3. **Label the hotline as the group's** wherever it is shown, or say nothing about who answers it.
4. **Keep one source per paragraph.** The why trio is one block used by two pages; the about
   paragraph is one block. A second copy of either is how they drift.
5. **Add the board and social responsibility only with a source.** The menu links exist; the
   content behind them was not read, so nothing about them belongs here yet.

## Open decisions for the owner

- Which slogan form is official: «نشيد لنبني حياة» or «نشيّد لنبني حياة»? Both are live on the
  group's site today.
- Is the office described as a branch, an agent or a franchise? The app currently says branch of
  the group and that it is not one of the listed branches.
- May the group's own paragraph, vision, mission and why points be reproduced on this site? The
  text is the group's, and this document records where each string came from so the answer can be
  applied to all of them at once.
