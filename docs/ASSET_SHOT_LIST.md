# Image shot list

The shopping list for the four content images and the icon set. Pair this with
[`ASSET_REPLACEMENT_GUIDE.md`](ASSET_REPLACEMENT_GUIDE.md), which covers *how* to drop the
files in and *what specs* they must meet.

Art direction in one line: **bright, calm, natural daylight; soft lilac/purple accents;
East African school setting; no identifiable pupils.** The UI is a light theme with a
purple primary (`#6745D7`) and pale lilac surfaces, so warm, airy photos with clean
backgrounds sit best and nothing fights the text.

---

## 1. The four content photos

### `discover-campus-hero.jpg` — the Discover screen hero

- **What it is about:** campus life as a whole — "Find your campus community." This is the
  first picture a new student sees, so it should read as *belonging* and *space to breathe*.
- **Must show:** an outdoor school courtyard / quad / walkway with trees or greenery. Warm
  daylight. Ideally a wide sense of place — buildings, paths, benches, shade.
- **Optional, nice:** two or three students in the middle distance, seen from behind or
  side-on, not facing the camera and not recognisable.
- **Composition:** **portrait ~4:5**, framing people from head to mid-thigh, with a little
  headroom. The display slot is portrait, so a 4:5 file shows in full and you control the
  framing instead of leaving it to the crop. Avoid wide empty skies and bare tarmac.
  If you only have a landscape frame, keep the subject in the middle third.
- **Also avoid:** busy signage or readable school names, harsh midday shadows, a single
  person filling the frame (they get cropped oddly), heavy HDR.
- **Spec:** 720 × 900 px, JPEG, ≤ 400 KB. (3:2 landscape at 1400 × 933 px also works if the
group is centred, but a portrait crop looks better in the slot.)
- **Search terms:** `school courtyard`, `campus quad trees`, `university walkway africa`,
  `school garden path`, `african school campus`.

### `discover-moment-study.jpg` — "Study, side by side" (`READ & LEARN`)

- **What it is about:** calm shared focus. Copy reads "A calm corner for shared focus."
- **Must show:** a study surface — open books, notebooks, a library desk, or a quiet
  reading corner. Could be a still life (books and pens on a desk) rather than people.
- **Composition:** **~1.6:1 landscape** to match the card slot exactly, so nothing is
  trimmed. If your only frame is square, keep the books and faces in the middle band —
  the top and bottom quarters will be cut.
- **Also avoid:** exam-hall anxiety vibes, laptops with readable screens, brand logos.
- **Spec:** 1200 × 741 px, JPEG, ≤ 300 KB.
- **Search terms:** `open books desk`, `library study table`, `notebooks pens flatlay`,
  `quiet reading corner`.

### `discover-moment-sport.jpg` — "Pitch-side energy" (`MOVE TOGETHER`)

- **What it is about:** friendly games and team spirit — not competitive result. Copy reads
  "Friendly games and good team spirit."
- **Must show:** a school football pitch, a ball on grass, or a goal net. Pitch-side rather
  than mid-match action.
- **Optional, nice:** legs and feet in motion, or a group huddle from a distance.
- **Composition:** **~1.6:1 landscape** (whole team, trophy, goalkeeper). Leave a little
  headroom above the tallest head and don't let the ball or the trophy fall outside the
  middle two-thirds.
- **Also avoid:** professional stadiums and floodlights, club kits or crests, close-ups of
  sweaty faces, anything that reads as a specific real school team.
- **Spec:** 1200 × 741 px, JPEG, ≤ 300 KB.
- **Search terms:** `football pitch grass goal`, `soccer ball on grass`, `school field
  football`, `kids playing football field` (choose a frame with no identifiable faces).

### `discover-moment-garden.jpg` — "Grow something together" (`CARE FOR CAMPUS`)

- **What it is about:** small acts for a greener campus. Copy reads "Small acts for a
  greener campus."
- **Must show:** seedlings, a school garden bed, a watering can, hands in soil, or potted
  plants on a windowsill.
- **Composition:** **~1.6:1 landscape** or square with the subject centred. The green should
  dominate slightly so the card reads as "environment" at thumbnail size.
- **Also avoid:** manicured golf-course lawns or botanical-garden exotica that doesn't look
  like a school project; no pesticide/agrichemical branding.
- **Spec:** 1200 × 741 px, JPEG, ≤ 300 KB.
- **Search terms:** `seedlings garden bed`, `watering can plants`, `hands planting soil`,
  `school vegetable garden`, `greenhouse seedlings`.

---

## 2. The icon set (a logo job, not a photo job)

These are not photographs — they must be a **flat, simple brand mark** (a monogram or a
small symbol) on a solid or transparent background. If you already have the ChapChap logo
from Figma, export it once and cut all five files from that single master. If you don't,
keep the current files: they already pass every check.

| File | What it needs to be |
| --- | --- |
| `icon.png` | 1024 × 1024, opaque square, mark centred with ~10 % padding. No text smaller than the mark. No rounded corners baked in — the OS applies its own mask. |
| `splash-icon.png` | 1024 × 1024, transparent, mark centred at ~55 % of the canvas width. Sits on white (`#FFFFFF`). |
| `android-icon-foreground.png` | 512 × 512, transparent, mark inside the middle ~66 % safe zone. |
| `android-icon-background.png` | 512 × 512, opaque flat colour — brand purple `#6745D7`, or the existing palette. |
| `android-icon-monochrome.png` | 432 × 432, transparent with a **single-colour silhouette** (pure black or white shape). The OS recolours it. |
| `favicon.png` | 48 × 48, the mark simplified until it survives at 16 px — usually drop interior detail. |

Practical rule for the tiny sizes: if the mark has thin strokes or more than two shapes,
it will turn to mush at 48 px and on the splash screen. Test by squinting at the file at
32 px before committing.

---

## 3. Where to get them, and the rules

- **Free and commercial-safe:** [Unsplash](https://unsplash.com), [Pexels](https://www.pexels.com),
  [Pixabay](https://www.pixabay.com). Download the **large** version, then downsize yourself.
- **Never** use Google Images, Pinterest, or a real school's social media posts.
- **No identifiable pupils or staff** — the repo requires synthetic placeholders. Prefer
  empty scenes, objects, distant/back-facing figures, or hands only. If a face is the point
  of the picture, don't use it.
- **Keep it plausibly local.** Naalya Schools is in Uganda; generic American-campus stock
  reads as wrong to the actual audience. Prefer East African / tropical greenery / African
  school architecture where you can find it — searches like `african school campus`,
  `kampala school`, `uganda university` on Unsplash and Pexels do return usable results.
- **Consistency beats individual quality.** Four photos from four different photographers
  with different colour temperature will look worse than four average photos that share one
  warm, bright look. Pick a set, not a collection.
- **Record what you use** in [`ASSET_CREDITS.md`](ASSET_CREDITS.md) — one row per file.

---

## 4. Quick checklist to hand to whoever is downloading

```
[ ] 1 portrait campus/group shot, ~4:5                       -> discover-campus-hero.jpg    (720x900,   <=400KB)
[ ] 1 landscape study/books still life, ~1.6:1              -> discover-moment-study.jpg   (1200x741,  <=300KB)
[ ] 1 landscape football pitch / ball / goal, ~1.6:1        -> discover-moment-sport.jpg   (1200x741,  <=300KB)
[ ] 1 landscape seedlings / garden / watering can, ~1.6:1   -> discover-moment-garden.jpg  (1200x741,  <=300KB)
[ ] logo mark, exported at 1024, 512, 432 and 48 px        -> icon / splash / adaptive / favicon
[ ] no identifiable faces, no readable school names, no brand logos
[ ] credits table updated
```
