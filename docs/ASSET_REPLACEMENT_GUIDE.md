# Replacing the app's images

Everything the app renders from disk lives in **one folder**:

```
apps/mobile/assets/images/
```

There are no image URLs, no CDN, and no Supabase Storage images. Each file is pulled
into the JavaScript bundle with `require(...)`, so replacing an image is literally
"put a better file at the same path" — **or** rename it and update the one line that
imports it.

---

## 1. What exists today

| File | Where it is used | Displayed at | Source spec to supply | Budget |
| --- | --- | --- | --- | --- |
| `discover-campus-hero.jpg` | Hero card on the Discover screen (`src/components/DiscoverVisuals.tsx`) | ~112 × 142 portrait slot (88 × 128 compact) | **Portrait ~4:5 (0.8) so nothing is cropped**, min 640 px wide (720 × 900 is ideal). A landscape 3:2 photo also works if the subject sits in the middle third. | ≤ 400 KB |
| `discover-moment-study.jpg` | "Study, side by side" card | 188 × 116 landscape | **~1.6:1 landscape** (e.g. 1200 × 741) to match the slot; a square file works if the subject sits in the middle band | ≤ 300 KB |
| `discover-moment-sport.jpg` | "Pitch-side energy" card | 188 × 116 landscape | **~1.6:1 landscape** (e.g. 1200 × 741) to match the slot; a square file works if the subject sits in the middle band | ≤ 300 KB |
| `discover-moment-garden.jpg` | "Grow something together" card | 188 × 116 landscape | **~1.6:1 landscape** or a square with the subject centred | ≤ 300 KB |
| `icon.png` | Installed app icon (iOS + Android fallback) | OS-managed | **Exactly 1024 × 1024** PNG, no transparency | ≤ 1 MB |
| `splash-icon.png` | Splash screen | Centred, `contain` | **Exactly 1024 × 1024** PNG, transparent background, mark inside the middle ~70 % | ≤ 512 KB |
| `android-icon-foreground.png` | Android adaptive icon (front layer) | Cropped to circle/squircle | **Exactly 512 × 512** transparent PNG, mark inside the middle ~66 % | ≤ 512 KB |
| `android-icon-background.png` | Android adaptive icon (back layer) | Full bleed | **Exactly 512 × 512** opaque PNG (usually flat colour) | ≤ 512 KB |
| `android-icon-monochrome.png` | Android themed icon | Recoloured by the OS | **Exactly 432 × 432** PNG, single-colour silhouette on transparency | ≤ 256 KB |
| `favicon.png` | Browser tab icon on web | 16–32 px | **Exactly 48 × 48** PNG | ≤ 64 KB |

### Match the file shape to the slot and nothing gets cropped

The images are drawn with `resizeMode="cover"` (`src/components/SafeArtworkImage.tsx`),
so the picture **fills** its slot and whatever overflows is cut off. The slot decides the
crop, so:

- **Hero:** the slot is **portrait** (~112 × 142, ratio 0.79). Export the artwork as
  portrait ~4:5 and the whole frame shows. A landscape 3:2 photo still works, but roughly
  the outer quarter on each side is discarded at render time — pointless on a group photo,
  where it throws away the people at the ends.
- **Moment cards:** the slot is **landscape** (~188 × 116, ratio 1.62). Export at ~1.6:1
  and nothing is trimmed. A square file loses its top and bottom quarters, which is fine
  for centred artwork (the garden illustration) and risky for photos with faces near the
  top edge.

Aspect ratios inside these ranges are accepted by `npm run check:assets`; the ratios above
are simply the ones that display pixel-for-pixel.

---

## 2. How to do the replacement

### Route A — straight from the GitHub website (no software installed)

1. Open `https://github.com/ochenjoshua5-jpg/thechapchapapp` → `apps/mobile` → `assets` → `images`.
2. Click the file you want to replace, then the **pencil (Edit)** icon dropdown →
   **Delete file** — *or* skip that and use **Add file → Upload files**.
3. Drag your new image in **using the exact same filename** (`discover-campus-hero.jpg`
   etc.). GitHub notices the existing file and replaces it rather than adding a second one.
4. Scroll down, choose **Create a new branch for this commit and start a pull request**,
   give it a name like `new-discover-photos`, and commit.
5. Open the pull request and merge it into `main` when you are happy.

**The filename is the whole contract.** Same name → zero code changes. Different name →
you must also edit the `require(...)` lines (step 4 in Route B) or the image silently
stops appearing.

> GitHub's web uploader is fine up to 25 MB per file. Never rename by editing the file
> content — delete + upload instead, otherwise Git keeps both blobs and the bundle grows.

### Route B — clone, edit, push (recommended when you need to crop/compress)

```sh
git clone https://github.com/ochenjoshua5-jpg/thechapchapapp.git
cd thechapchapapp
```

1. **Get a good image.** Free, commercially usable, no attribution required:
   [Unsplash](https://unsplash.com), [Pexels](https://www.pexels.com),
   [Pixabay](https://pixabay.com). Search `school courtyard`, `students studying`,
   `football pitch`, `school garden`, `campus` and download the **large** version.
   If you want attribution for courtesy, add a row to
   [`docs/ASSET_CREDITS.md`](ASSET_CREDITS.md).
2. **Resize and compress.** Easiest is [squoosh.app](https://squoosh.app) (runs in the
   browser): set width to 1000–1200 px, choose **MozJPEG quality 78–82**, and confirm the
   preview still looks sharp. With ImageMagick installed you can do the whole job in one
   command:

   ```sh
   # square moment card, centre crop
   magick input.jpg -resize 1000x1000^ -gravity center -extent 1000x1000 \
     -strip -interlace Plane -quality 80 apps/mobile/assets/images/discover-moment-study.jpg

   # landscape hero, 3:2
   magick input.jpg -resize 1400x1000^ -gravity center -extent 1400x933 \
     -strip -interlace Plane -quality 80 apps/mobile/assets/images/discover-campus-hero.jpg
   ```

3. **Drop the file in** at `apps/mobile/assets/images/<same filename>`.
4. **Only if you renamed something**, update the four lines in
   `apps/mobile/src/components/DiscoverVisuals.tsx`:

   ```ts
   const heroArtwork = require('../../assets/images/discover-campus-hero.jpg');
   const studyMomentArtwork = require('../../assets/images/discover-moment-study.jpg');
   const sportMomentArtwork = require('../../assets/images/discover-moment-sport.jpg');
   const gardenMomentArtwork = require('../../assets/images/discover-moment-garden.jpg');
   ```

   Icon/splash/favicon paths live in `apps/mobile/app.json` — same rule.
5. **Verify before pushing:**

   ```sh
   cd apps/mobile
   npm ci                  # first time only
   npm run check:assets    # dimensions, format, file size, broken require() paths
   npm run check           # typecheck + lint + unit tests
   ```

6. **Look at it, then push:**

   ```sh
   npm run web             # or: npx expo start -c
   ```

   `-c` clears the Metro cache. Reusing the same filename can otherwise keep serving the
   old picture for a while.

   ```sh
   git checkout -b new-discover-photos
   git add apps/mobile/assets/images
   git commit -m "Replace Discover artwork with higher quality photos"
   git push -u origin new-discover-photos
   ```

   Then open a pull request from that branch to `main`.

### Route C — change images without shipping a new build (optional, later)

Bundled images can only change by rebuilding the app. If you want to swap a photo
remotely, upload it to Supabase Storage (or any HTTPS CDN) and change the `source` prop
from a bundled file to a URI:

```ts
<SafeArtworkImage
  accessibilityLabel="Students relaxing in the school courtyard"
  fallbackColor="#DED6FF"
  source={{ uri: 'https://<project>.supabase.co/storage/v1/object/public/app-art/hero.jpg' }}
  style={styles.heroImage}
  testID="discover-campus-hero-image"
/>
```

`SafeArtworkImage` already catches `onError` and draws the branded fallback, so a dead URL
degrades gracefully instead of showing a broken image. Trade-off: requires network on
first load, and the app's offline-first demo guarantee weakens. Keep bundled files until
you actually need remote swaps.

---

## 3. Two things that catch people out

**Accessibility labels describe the picture.** Every bundled image carries a label that
says what is actually in it — for example the hero reads *"Students and a teacher in school
uniform standing in front of the Naalya S.S. Egyogere Campus crest"*. If you swap an image,
change its label to match, otherwise the app tells screen-reader users a story about a
picture that is no longer there.

Follow the W3C/WCAG 1.1.1 conventions the labels already use: describe the content, not
the medium (no "image of", no "illustrated" unless it genuinely is a drawing), keep it to
one short sentence, and mark purely decorative artwork as inaccessible instead of labelling
it.

Two labels are asserted in tests, so a rename there breaks the suite:

```ts
// src/components/__tests__/DiscoverScreen.test.tsx
expect(getByRole('image', { name: 'Students and a teacher in school uniform … crest' })).toBeTruthy();
expect(getByText('Sample ideas only — not live posts or event listings.')).toBeTruthy();
```

`npm run check:assets` also prints a reminder if a label still starts with `"Illustrated …"`
while you are swapping artwork.

**Icons do not hot-reload.** `icon.png`, `splash-icon.png`, the Android adaptive layers and
`favicon.png` are baked in at build time. On the web preview, restart the dev server; for
the Android APK, re-run the `Android APK` GitHub Actions workflow after merging.

---

## 4. Rules for the images themselves

- **No real pupils or staff.** This is a synthetic demo (`README.md`), and the repo's
  [component inventory](COMPONENT_SCREEN_INVENTORY.md) already requires synthetic
  placeholders instead of real pupil photos. Use stock photos of adults, empty
  campuses, objects, or illustrations — no identifiable students, no school-branded
  uniforms from a real school.
- **Free licences only.** Unsplash / Pexels / Pixabay, or your own artwork. Never paste a
  Google Images result — that is someone else's copyrighted photo.
- **Keep the file small.** Every bundled image ships inside the APK. 4 content images at
  ≤ 400 KB each is about 1 MB; the same four at 4 MB each is a 16 MB download.
- **Always JPEG for photos, PNG only for icons/logos** (transparency, flat colours).
  A 1000 px JPEG is usually 10× smaller than the same PNG.

---

## 5. Checklist

- [ ] Image is at least as large as the "source spec" in the table above
- [ ] Aspect ratio matches (square for moment cards, ~3:2 for the hero)
- [ ] Subject sits in the middle of the frame so `cover` cropping does not cut it
- [ ] File is under the size budget and compressed
- [ ] Filename identical, or `require()` / `app.json` updated
- [ ] Accessibility label still describes the picture
- [ ] `npm run check` passes (it runs `check:assets` first)
- [ ] Dev server restarted with `-c` and the screen checked on a phone-size viewport
- [ ] Pull request merged to `main`
