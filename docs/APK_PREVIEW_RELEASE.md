# ChapChap standalone Android preview APK — verified CI build

- Date: 2026-12-01 UTC
- Branch: `arena/ea26e452-thechapchapapp`
- Workflow: `.github/workflows/android-apk.yml` (jobs: `quality-and-rls` → `build-standalone-apk`)
- **Current tip `a68e2ab`**: push run [46585006603](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46585006603) — **both jobs SUCCESS** — and PR check run [46585011760](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46585011760) — **both jobs SUCCESS**
- Current artifact: **`ChapChap-v0.1.0-preview-a68e2ab.apk`** — **21,419,448 bytes (~20.4 MB)**, artifact id `15457982920`, expires 2026-12-15T06:18:06Z (built from `a68e2ab`, the only change vs `53bc856` is the revert of an accidental edit to `npm run android/ios` scripts, which the APK pipeline does not use)

> This is a **preview demo** build of a prototype. It is not a production
> release, not store-approved, and must not be used with real student data.

## Direct download (requires GitHub access to this repo)

1. Open https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46585006603
2. Scroll to the **Artifacts** section at the bottom of the page.
3. Click **ChapChap-v0.1.0-preview-a68e2ab.apk** — the browser downloads `ChapChap-v0.1.0-preview-a68e2ab.apk.zip` containing the APK.
4. Unzip it (the APK is already named `ChapChap-v0.1.0-preview-a68e2ab.apk`).

An earlier verified build is also available:
`ChapChap-v0.1.0-preview-53bc856.apk` (21,419,446 bytes, artifact id `15444827270`) from run
[46554652905](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46554652905) (head `53bc856`; head then `b504912`, verified by PR run [46559816273](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46559816273), both jobs SUCCESS, expiry 2026-12-15T02:13:09Z). Both artifacts expire 2026-12-15; download before then or rebuild via the workflow.

> This documentation commit is docs-only; `a68e2ab` is the verified source of the APK above.

An earlier twin artifact from the PR run against `53bc856` (merge ref `e162210`) is also available:
`ChapChap-v0.1.0-preview-e162210.apk` (21,419,486 bytes, artifact id `15444486806`) on run
[46554657774](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46554657774), same green result.
GitHub artifacts, not releases — no app-store or Play distribution is involved. Artifacts
expire 2026-12-15; download before then or rebuild via the workflow.

## Install on an Android phone (4 steps)

1. On the phone, open **Settings → Security** (wording varies: *Install unknown apps* / *Install unknown apps from this source*) and allow your browser or file manager to install apps.
2. Transfer the APK to the phone (USB, or re-download from the run page in the phone browser), then tap it from the Downloads/Files app.
3. Tap **Install** when prompted by the Android installer. The APK is signed only with the default debug/release signing config used by Expo CNG builds — it is a preview, not a Play Store signature.
4. Open **ChapChap** from the launcher. It boots into the built-in synthetic demo; no Supabase account, backend, or cloud login is required.

## What the green build actually verified

The same results hold for both verified builds; run IDs below cite the earlier `53bc856` run and the current `a68e2ab` run (`46585006603` push / `46585011760` PR check, both jobs SUCCESS).

### `quality-and-rls` — SUCCESS (runs 46554652905 and 46585006603 / 46585011760)

- `npm run check`: TypeScript + ESLint clean; **Jest 230/230 tests passed (43 suites)** locally and in CI.
- `npx supabase@3.4.0 start` (Ubuntu runner, Docker) → `db reset` (all **8 migrations** re-applied from scratch) → `npx supabase@3.4.0 test db` (**8 pgTAP authorization/catalog test suites**) → `stop --no-backup`. The pgTAP step exits non-zero on any failing assertion, and the job is green, so **all 8 suites pass in CI**.
- The `profiles_owner_rls` pgTAP suite previously used a 3-arg `throws_ok` call that could never match (the expected-message landed in the errcode argument). Fixed in `5e33abd`.
- Offline, the suites were additionally verified against a from-source **pgTAP 1.3.4** install: **8/8 files pass, 329/329 assertions** (day3 catalog readonly 10, day5 onboarding 30, day6 profile/preferences 23, day7 discovery 32, day9 UGC 88, day11 community connections 61, day12 safety centre 80, profiles owner RLS 5). This offline run is supporting evidence; the CI green job is the authoritative gate.

### `build-standalone-apk` — SUCCESS (runs 46554652905 and 46585006603 / 46585011760)

- `expo prebuild --platform android --clean` (Continuous Native Generation; nothing generated is committed).
- `./gradlew assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a,armeabi-v7a` (RN new architecture, Hermes, minified per `android.enableMinifyInReleaseBuilds=true`).
- `scripts/verify-standalone-apk.sh` — **embedded-bundle security and contents scan: PASSED**:
  - `classes.dex` embedded; `assets/index.android.bundle` present (Hermes) → the APK runs fully offline without Metro.
  - Extraction scan and raw `strings` scan found zero matches for `sb_secret_<token>`, `service_role`, `SUPABASE_SERVICE_ROLE_KEY`, `sb_service_<token>`, `PRIVATE KEY`, `postgres://`, `postgresql://`.
  - Documented allow-list: the raw string table of this bundle contains `sb_secret__fbBatchedBridgeConfig` — the app's key-rejection prefix literal (`key.startsWith('sb_secret_')` in `apps/mobile/src/auth/config.ts`) sitting byte-adjacent to the React Native internal string `__fbBatchedBridgeConfig is not set…` in Hermes layout. It is validation code, not a credential. The scanner only discards those exact adjacencies (token-isolated, `-o` matching); any other material fails the build. Verified locally against the real demo Hermes bundle.
- `EXPO_PUBLIC_BACKEND_MODE=demo`, `EXPO_PUBLIC_DEMO_AUTH=true`, `EXPO_PUBLIC_ALLOW_PREVIEW_DEMO=true` are baked in at build time: the app runs its synthetic demo backend. **No Supabase URL or key of any kind is embedded.** The demo account is available because the preview flag is set; in day-to-day development (`__DEV__`) the fixture additionally requires the development build.

## Security posture and remaining gates

Verified here does **not** mean production-ready. Remaining gates (unchanged from `docs/DAY14_STABILIZATION.md`):

1. Review & validation of the PRD: product scope, age/consent, privacy, and store policies; this build is a synthetic demo for evaluation only.
2. Safety Centre is not an operational moderation service: reports are device-local in demo mode; no moderator, SLA, or safeguarding contact is configured. Do not present it as one.
3. No real student data, real accounts, or production signup until database authorization is re-verified against your own stack and the auth/consent model is approved.
4. Notifications, chat (realtime), uploads/Storage, and dating/romance features are disabled or not implemented; re-enable only behind the reviewed gates.
5. npm advisories: 11 moderate (full tree) / 3 moderate (production-only) were recorded in Day 14; no audit fix was applied there, and none was applied as part of this build.
6. Physical-device and end-to-end verification (onboarding → Discover → Feed → report/block) has not been performed; the passing Jest suites are not an E2E substitute.
7. Signing: the APK is not signed with a production key and is not distributed via any store; treat installation on non-test devices as out of scope.
8. `SUPABASE_SERVICE_ROLE_KEY` is read only inside the server-side Edge Function (`supabase/functions/delete-my-account`); it is not part of this APK.
9. Date 2026-12-15: GitHub artifact expiry; rebuild from the branch to regenerate.

## Reproducing the build

```sh
git checkout arena/ea26e452-thechapchapapp
cd apps/mobile && npm ci && npm run check
cd ../..
npx supabase@3.4.0 start && npx supabase@3.4.0 db reset && npx supabase@3.4.0 test db && npx supabase@3.4.0 stop --no-backup
```

Or push/PR against the branch, or `gh workflow run android-apk.yml --ref arena/ea26e452-thechapchapapp`.
Build profile input `preview-demo` (default) is accepted; the configuration is documented in the workflow env block.
