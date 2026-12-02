# ChapChap mobile — offline demo and Day 14 stabilization

Expo Router + React Native + TypeScript. This remains a prototype, not a production-ready student app.

> Current configuration supports hosted Supabase with `EXPO_PUBLIC_BACKEND_MODE=supabase` on web and native. Set `EXPO_PUBLIC_SUPABASE_URL` to the project HTTPS URL and `EXPO_PUBLIC_SUPABASE_ANON_KEY` to a public anon/publishable key; see `.env.example`. Signup is off by default; `EXPO_PUBLIC_SIGNUP_ENABLED=true` opts in the app action (also enforce signup policy in Supabase; a client flag is not a security boundary). Web sessions use localStorage, which is accessible to scripts on the origin; native sessions use chunked SecureStore. Hosted mode sends credentials and data to the configured project. Configure migrations, RLS, email confirmation, redirect URLs and safeguards and validate them independently before use. This change does not approve use with real student data. No hosted end-to-end, email confirmation, or device testing is claimed. Supabase free-tier quotas and policies may change. Historical Day 14 results below describe the prior local-only state.

## Included

- **Offline-first data boundary:** screens use a typed `BackendRepository` with `demo`, optional `local-supabase`, and a fail-closed `unavailable` configuration state. One runtime selection drives both data and auth modes.
- **Community catalogue:** campus options for Bweyogerere, Namugongo, and Lugazi; interests, groups, and a community directory. Directory rows are static catalogue records, separate from authenticated accounts and private profiles; they do not verify student or school identity. The selected campus filter is stored only on the device.
- **Offline guest access:** the entry option says “Continue as guest”; the bundled repository makes no Supabase or fetch calls. Community directory entries are not authenticated or school-verified accounts.
- **Optional local Supabase:** campus and interest options are read from versioned catalogue tables; curated groups come from the filtered `discover_community` RPC. Catalogue reads are RLS-enabled and read-only to `anon` and `authenticated`; community directory entries are separate from auth users and private `profiles`.
- **WelcomeFlow**, **AuthMethodPicker**, **SignIn**, and **SignUp** routes follow the supplied screenshot hierarchy. Phone/SMS OTP and school verification are not implemented.
- **Auth modes:** explicit `supabase` mode accepts hosted HTTPS or local testing URLs and public anon/publishable keys. The legacy `local-supabase` mode remains local-only. Demo fixtures require explicit demo mode and a development build or preview opt-in; invalid settings fail closed. Service-role/secret keys are rejected.
- **Session lifecycle:** native Supabase sessions use Expo SecureStore. The browser stores sessions and the development fixture marker in localStorage. Supabase refresh pauses in the background and resumes on foreground. Sign-out clears the local session and local account data.
- **Route and profile boundary:** signed-out tabs are redirected, and the minimal `profiles.user_id` read relies on owner-only RLS. Profile/auth data remains separate from the demo catalogue.
- Accessible loading, validation, bad-credential, offline/retry, empty, and backend-unavailable states. Raw provider/SQL error text is not displayed or logged.

## Run the offline demo

Run from `apps/mobile/`:

```sh
cp .env.example .env
npm ci
npm run check
EXPO_PUBLIC_BACKEND_MODE=demo npm run web -- --host lan
```

Install JavaScript dependencies once; after that, the offline catalogue and guest session require no internet or Supabase service at runtime. Use **Continue as guest**, then open **My Space** to sign out. Relaunching the development app restores the local guest session and campus filter until sign-out. An Expo development preview still serves its bundle from the local development computer; no external backend is called.

For a dedicated offline release preview, set both `EXPO_PUBLIC_BACKEND_MODE=demo` and `EXPO_PUBLIC_ALLOW_PREVIEW_DEMO=true` at bundle time. The local guest session and catalogue remain preview data, not authenticated or verified user records. Without the explicit preview flag, a release bundle requesting demo fails closed. Never use that flag for a production build; Expo public environment values are embedded in the bundle, not secrets.

Native session credentials and the demo session marker use chunked SecureStore. Larger non-secret local state uses AsyncStorage 2.2.0 (the version bundled in Expo SDK 58's compatibility manifest), with localStorage on web. AsyncStorage is persistent but **not encrypted**: use synthetic data only in demo/preview builds. Sign-out and demo account deletion remove local account state, including drafts. This does not migrate data from earlier SecureStore-based demo installs.


### Password recovery limitation

The sign-in screen can request a Supabase recovery email. The app does **not** yet handle the recovery redirect, exchange a PKCE code, or offer a new-password screen, so the reset journey is not complete or verified on web or native. Configure and test a secure recovery destination and Supabase redirect allowlist before relying on this feature; the default project Site URL alone does not implement password recovery. No hosted email delivery or device deep-link test has been performed.

## Static web and Android build profiles

`EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web` writes static files to `dist/`, suitable for static hosting such as Vercel. The export alone does not enable interactive demo authentication in a release bundle: for a synthetic-only preview, also set `EXPO_PUBLIC_ALLOW_PREVIEW_DEMO=true` at export time. For GitHub Pages under a repository subpath, configure and test Expo Router's `experiments.baseUrl` for that path before deployment. Hosting availability and free-tier limits depend on the provider.

`eas.json` includes `preview` (standalone synthetic demo APK) and `production` (AAB) profiles. These are build configurations, not evidence of a built or production-ready app. EAS cloud builds are optional and subject to provider quotas; the existing GitHub Actions workflow builds a standalone demo APK without EAS cloud. Local Android builds require the Android SDK/JDK and appropriate signing; a production AAB needs owner-controlled signing and release approvals. The production profile does not opt into demo fixtures and the app is not ready for real users.

The configured ID remains `ug.chapchap.preview` to avoid breaking updates to existing preview installs. `ug.chapchap.app` is a proposed final ID, not an ownership or availability claim; confirm Play Console ownership, signing and migration consequences before changing `app.json`. A different application ID installs as a separate app, not an update.

## Android native preview configuration

The preview application ID is `ug.chapchap.preview`, with Android version code 1 and adaptive icon assets. The SDK 58 prebuild handles Android edge-to-edge automatically; the removed `android.edgeToEdgeEnabled` option must not be added. The status bar defaults to dark icons on the light app background, while the dark auth screen selects light icons. Native soft input is configured to resize, and chat hides the tab bar while the keyboard is open. Location, camera, contacts, microphone, and media/storage permissions are explicitly blocked from manifest merges for this pilot.

Public Expo config and unit tests do not prove the final merged manifest or physical-device keyboard/gesture layout. Inspect the manifest and test Android devices, screen sizes, navigation modes and keyboards when an APK is built.

## Optional local Supabase

A local-only configuration and versioned migrations are provided in the repository root at `supabase/`. From the repository root, with a compatible free container runtime installed:

```sh
npx --yes supabase@3.4.0 start
npx --yes supabase@3.4.0 db reset
npx --yes supabase@3.4.0 status
npx --yes supabase@3.4.0 test db
npx --yes supabase@3.4.0 stop
```

See [`docs/DAY3_BACKEND.md`](../../docs/DAY3_BACKEND.md) for local start/stop/reset instructions, configuration, the Day 3 container attempt log, schema details, and the top-10 GitHub reference guide. The current sandbox has no Docker or Podman runtime; `supabase/config.toml` validates under Supabase CLI 3.4.0, but local migration/pgTAP execution remains pending.

To use local Supabase from a native development build, switch to `EXPO_PUBLIC_BACKEND_MODE=local-supabase` and set `EXPO_PUBLIC_SUPABASE_URL` plus either `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `EXPO_PUBLIC_SUPABASE_ANON_KEY` in ignored `apps/mobile/.env`. Use only a public anon/publishable key; never add a service-role/secret key to the mobile app. Hosted URLs require explicit `supabase` mode, described above.

- Android emulator: local Supabase is normally reachable at `http://10.0.2.2:54321`.
- Physical Android device: use the development computer's private LAN IP, not `localhost`.
- The legacy `local-supabase` mode rejects browser endpoints. Explicit `supabase` mode supports hosted HTTPS and local testing URLs in the browser, subject to browser mixed-content and CORS restrictions.
- If local Supabase is requested but unavailable in a development build, the app falls back to demo fixtures with a visible configuration notice. Demo mode remains the recommended no-network path.

Local account creation is gated by default. Only after confirming the local auth configuration is suitable for synthetic testing, set `EXPO_PUBLIC_LOCAL_SIGNUP_ENABLED=true` in the ignored development `.env`. The checked-in local Supabase config disables email confirmation and phone signup for the local stack only; this is not a production auth bypass and does not implement custom OTP. Hosted mode keeps the signup action off unless explicitly enabled; server-side signup policy, email delivery and production verification require separate review.

Database tests are in `supabase/tests/database/`. `day3_catalog_readonly.test.sql` checks catalog reads and anonymous write denial. `profiles_owner_rls.test.sql` covers anonymous denial, owner read, and a second authenticated user's denied cross-read. They require a running local Supabase/Postgres stack and have **not** been executed in this sandbox.

## Routes and checks

- `/` — WelcomeFlow and session resume gate
- `/auth/method` — email/password, disabled phone/SMS, development fixture, sign-up gate
- `/auth/sign-in`, `/auth/sign-up` — local Supabase forms
- `/(tabs)` — Home, Discover (community groups and directory), Mukwanos, Chats, My Space; protected by the auth session gate

Run checks from `apps/mobile/`:

```sh
npm run check:assets
npm run typecheck
npm run lint
npm test
npm run check
EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web
```

`npm run check:assets` (repo script `scripts/check-assets.mjs`, also part of `npm run check`) verifies every bundled image in `assets/images/` for format, dimensions, aspect ratio and file-size budget, and that no `require()` points at a missing file. See [`docs/ASSET_REPLACEMENT_GUIDE.md`](../../docs/ASSET_REPLACEMENT_GUIDE.md) before swapping any artwork.

The export is a bundle check; interactive demo auth is gated by `__DEV__` unless the explicit release-preview opt-in is set. Automated tests cover explicit demo-mode selection, offline fixture reads, local campus preference persistence, safe local Supabase parsing, accessible Discover filters and retry state, session behavior, route gating, and auth error mapping. They do not substitute for Supabase pgTAP or Android/device screen-reader testing.

## Day 14 clean setup and current validation

On 2026-11-29, the documented clean setup was followed with `cp .env.example .env` and `npm ci --no-audit --no-fund` (1,234 packages installed). After the catalogue/name cleanup, `npm run check` passed: TypeScript, ESLint, and 43 Jest suites / 230 tests passed. Jest emitted non-fatal React `act(...)` warnings in component tests. `EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web` passed in the earlier Day 14 check. The local web development preview also started on port 8081 without cloud login; it is a development preview, not an Android build or end-to-end browser result.

Supabase CLI 3.4.0 reports `supabase/config.toml` valid. `npx --yes supabase@3.4.0 start` is blocked because Docker and Podman are absent. No local database reset, migration execution, pgTAP/RLS test, or SQL allow/deny test ran; database access control remains unverified. No JDK/Android SDK/ADB/Gradle/device was available, so no APK or Android/Expo Go test was produced. Component tests cover small-width layout, offline/retry states, image-error fallbacks, accessibility roles/labels, and reduced motion, but hardware viewport, keyboard, screen-reader, and full click-through checks remain unverified.

The fresh npm audit reported 11 moderate advisories in the full dependency tree and 3 moderate in the production-only tree; no high/critical advisory was listed at the chosen threshold. No dependency fix was applied because the suggested forced Expo 52 downgrade is incompatible with this SDK 58 app. Exact commands, secret/media scans, feature gates, and blockers are recorded in [`docs/DAY14_STABILIZATION.md`](../../docs/DAY14_STABILIZATION.md).

## Scope and security notes

- ChapChap PRD v3 remains unlocated. The Day 3 community-member directory and campus/group catalogue are static catalogue entries, separate from auth/profile records; they do not verify student identity. No school domain, student verification, age/consent, phone, or private profile field was inferred.
- The screenshots contain phone/SMS and school-verification concepts. Those are intentionally not implemented: no paid SMS, fake OTP, email sender, verification badge, or claim that an account is a student.
- `AuthSession` exposes only an internal user ID and a demo flag. The private `profiles` row contains the owner ID plus the allow-listed campus/onboarding/consent, display name, optional pronouns/bio, interests, visibility/preferences, and timestamps. The schema adds no email, phone, DOB, guardian contact, home address, photo URL, or coordinates; profile RLS and RPC authorization are statically defined but were not database-tested on Day 14.
- `.env`/local Supabase env files and local/private seed files are ignored. The offline catalogue is migration-managed and separate from account/profile records. Do not log passwords, session tokens, email addresses, service-role keys, SQL/provider errors, or private profile data.
- The Day 14 dependency audit found 11 moderate advisories in the full tree and 3 moderate in the production-only tree; no high/critical advisory was listed. npm's forced fix suggestion would downgrade Expo to 52.0.49, incompatible with this Expo 58 app, and was not applied. See [`docs/DAY14_STABILIZATION.md`](../../docs/DAY14_STABILIZATION.md) for the exact report and all limits.
- Day 14 had no Android SDK/JDK, ADB, Gradle, Docker, Podman, PostgreSQL client, browser automation binary, or physical device. No local database reset, pgTAP/RLS execution, APK, Expo Go, or device accessibility test was completed. These remain validation blockers; do not treat the prototype as production-ready or store-approved.
