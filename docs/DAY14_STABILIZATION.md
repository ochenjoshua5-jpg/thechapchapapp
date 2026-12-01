# Day 14 — audit and stabilization

> **Update 2026-12-01:** the database authorization tests no longer remain blocked — see `docs/APK_PREVIEW_RELEASE.md` for the verified standalone Android preview APK built by CI (run 46554652905), the green `pgTAP` results in CI, and the embedded-bundle security scan. The Android APK now exists and was verified on this branch; Web export / web demo notes below reflect Day 14's environment.

- Date: 2026-11-29 UTC
- Branch: `arena/a4af9e33-thechapchapapp`
- Baseline: `ed40d71500f29a78e2dac83e4de88a7787632154` (`main` merge commit for PR #13)

## Executive result

This was a clean-setup, validation, security-review, and documentation pass. No application feature code was changed. The offline synthetic demo can be bundled locally for web and the Expo web development server started without a cloud account or paid build service. A local APK was **not** produced. No Supabase database was available, so migrations, pgTAP/RLS, and allow/deny database tests were **not run**. Do not treat the database authorization design as verified or this prototype as production-ready/store-approved.

| Acceptance area | Day 14 result |
|---|---|
| Zero-cost / no-cloud-login demonstration | Web development server started in explicit `demo` mode on port 8081; it binds to `0.0.0.0`. Server-rendered HTML was returned. No cloud login or hosted backend was used. Client-side browser interaction was not exercised in this sandbox. |
| Typecheck, lint, and unit/component tests | **Passed:** `npm run check`; TypeScript and ESLint passed; Jest reported 42 suites / 220 tests passed. These are automated component/repository tests, not a full end-to-end browser or device run. |
| Web bundle | **Passed:** explicit demo-mode Expo web export completed. This is a web export, not an Android build. |
| Supabase config | **Passed:** CLI 3.4.0 `config validate`. |
| Database reset, migrations, RLS and SQL allow/deny tests | **Blocked / not run:** Supabase `start` could not find Docker or Podman. No local database existed to reset or test. This remains a critical pre-launch verification blocker. |
| Android APK / physical device | **Not available here:** JDK, Android SDK, ADB, Gradle, emulator, and a physical Android device were absent. No APK was built and Expo Go was not exercised. |
| npm dependency advisories | **Findings:** 11 moderate advisories in the full tree and 3 moderate in the production-only tree; no high/critical advisory appeared in the recorded `--audit-level=high` runs. See details below. |

## Clean setup and executed commands

Commands ran from `apps/mobile/` unless a repository-root command is shown.

| Command | Result |
|---|---|
| `cp .env.example .env` | Completed. The resulting local file contains the synthetic demo template and is ignored by Git. |
| `npm ci --no-audit --no-fund` | Exit 0; installed 1,234 packages. npm warned that nested `jest-watch-typeahead@3.0.1` expects Jest `^30` while this app pins Jest `29.7.0`, and printed dependency deprecation notices (including `inflight`, `glob`, `whatwg-encoding`, and ESLint 9.39.5 being outside support). No lockfile change was made. |
| `npm run check` | Exit 0. `tsc --noEmit` passed, `eslint .` passed, and Jest reported **42 passed suites, 220 passed tests, 0 snapshots**. |
| `EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web` | Exit 0. Expo exported the web app to ignored `apps/mobile/dist`; the output listed 22 assets and 25 web bundles. This is a compile/export check only. |
| `EXPO_PUBLIC_BACKEND_MODE=demo npm run web -- --host lan` | Started as the live local web demo on `0.0.0.0:8081`; Metro reported the web bundles compiled. It printed a non-blocking warning that it could not download the newest React Native DevTools and used its fallback. Initial HTTP requests made during first compilation timed out; after bundling, `GET /` and `GET /auth/method` returned the same 2,232-byte server-rendered loading shell. No browser JavaScript/hydration or click-through was tested. |
| `npm audit --audit-level=high` | Exit 0 at the requested severity threshold; report listed **11 moderate** advisories, including `glob` and `minimatch` dependency paths. No high/critical advisory was listed. |
| `npm audit --omit=dev --audit-level=high` | Exit 0 at the requested threshold; report listed **3 moderate** advisories in the Expo fingerprint / `minimatch` dependency chain. npm's `--force` suggestion would downgrade Expo to `52.0.49`, which was not applied to this Expo 58 app. No audit fix was applied. |
| `npx --yes supabase@3.4.0 config validate` (repository root) | Exit 0: `supabase/config.toml is valid`. CLI version was 3.4.0. |
| `npx --yes supabase@3.4.0 start` (repository root) | **Exit 1:** `docker: command not found (podman also not found)`. No containers were started. |
| `git diff --check` | Exit 0 for tracked changes; a separate trailing-whitespace scan of all three handoff documents also passed, including the new untracked report. |

### Database and authorization tests

There are eight checked-in migrations and eight SQL authorization/catalog test files:

- `day11_community_connections_authorization.test.sql`
- `day12_safety_centre_authorization.test.sql`
- `day3_catalog_readonly.test.sql`
- `day5_onboarding_authorization.test.sql`
- `day6_profile_preferences_authorization.test.sql`
- `day7_discovery_authorization.test.sql`
- `day9_ugc_authorization.test.sql`
- `profiles_owner_rls.test.sql`

The local Supabase configuration validates, but `supabase start` failed because neither Docker nor Podman is installed. Accordingly, **no `db reset`, migration execution, `supabase test db`, pgTAP, RLS, or database allow/deny test was performed**. No hosted Supabase project was contacted. The 220 Jest tests do not substitute for these database tests. Treat owner isolation, report confidentiality, block enforcement, and all SQL grants/RLS policies as unverified until the local database suite is run.

## Automated UI/repository coverage vs. unperformed manual testing

The passing Jest suite includes coverage for:

- Synthetic demo sign-in/session restore and a development-only demo gate; real signup remains gated.
- Onboarding campus, consent, profile, interests, privacy, completion, and saved-state behavior.
- Discover filters, retry/error paths, bundled-image error fallbacks, a small-width single-column layout, reduced-motion behavior, and report-sheet entry points.
- Feed offline/retry behavior, text/poll interactions, idempotent submission, and report entry points.
- Report/block UI behavior and demo repository propagation of a block across Discover, Feed, and Connections.
- Chat gate behavior for real accounts and routes without the exact synthetic session; the local demo repository rejects unaccepted/non-member conversations and blocked peers.

These are component/repository tests under Jest/React Native Testing Library. There was no browser automation binary, and no Android SDK/device or screen reader. Therefore the full signup/demo → campus/profile → Discover → Feed → report/block journey was **not** clicked through end-to-end. Android small/standard device viewports, keyboard behavior, actual network-offline operation, Android image loading, assistive-technology output, and device Reduce Motion were **not** validated. The unit tests for responsive layout, offline/error states, image failures, accessible roles/labels, and reduced motion are useful coverage but not hardware/device evidence.

## Static security and dependency review

### Secrets, keys, and client bundle

- The only tracked env-shaped file found was `apps/mobile/.env.example`; local `.env` is ignored. The template selects demo mode and contains no credential value.
- Targeted source scans found no embedded private-key PEM, Supabase `sb_secret_` key, service-role key value/assignment, or common API-token pattern. Expected `service_role` SQL role names and a deliberately fake `service_role=secret` test string are not credentials.
- `supabase/functions/delete-my-account/index.ts` reads `SUPABASE_SERVICE_ROLE_KEY` from `Deno.env` inside a trusted server-side Edge Function. No service-role key value is committed; this function is not part of the mobile app bundle. Its deployment environment and behavior were not exercised here.
- A targeted scan of the 49 exported files (14,330,111 bytes total; 26 text files) found zero matches for the scanned private-key, Supabase secret-key value, service-role assignment, common API-token, and JWT-shaped-secret patterns; zero `*.supabase.co` URL strings; and zero Supabase Storage bucket API references. The client bundle does contain the literal `sb_secret_` prefix check and generic warning text used to reject secret-format keys; that is validation code, not a key value. This is a targeted static scan, not a general security certification.

### Private fields and media

Static review of the profile migrations found the minimal owner-bound `user_id` row extended with campus/onboarding/consent state, display name, optional pronouns and bio, interests, visibility/preferences, timestamps, and a verification status constrained to `pending`. The checked-in profile schema does not add email, phone, date of birth, guardian contact, home address, photo URL, or location coordinates. Age-consent UI does not create a DOB field. The migrations define owner-scoped read access and allow-listed write RPCs; **their runtime authorization remains unverified because pgTAP could not run**.

No Supabase Storage bucket, `storage.objects` policy, upload path, or public media bucket was found in app source or migrations. Discover artwork is bundled with the app. Feed UI explicitly gates image/video/music/story media; text and polls are the enabled prototype formats. This does not validate future upload/security requirements.

### Paid services and build configuration

The mobile package manifest contains the Expo / React Native / Supabase JavaScript client and test/tooling dependencies; no paid SDK, EAS build configuration, or paid backend integration was added for this pass. `npm ci`, Jest, the web export, and the web dev server ran locally without cloud login. No EAS/cloud build, paid service, app-store enrollment, or store submission was attempted. This is a manifest/configuration review, not a separate legal license audit.

### Runtime gates and backend fallback

- `.env.example` selects `EXPO_PUBLIC_BACKEND_MODE=demo`; demo fixtures run locally and make no Supabase calls. The demo account is available only when `__DEV__` is true; a release build disables it.
- Demo signup, phone/SMS OTP, school verification, and real-student claims are not available. Local email/password signup requires a valid local Supabase URL and public anon/publishable key plus `EXPO_PUBLIC_LOCAL_SIGNUP_ENABLED=true` in a development build; the flag is off by default. Hosted Supabase URLs and service-role/secret keys are rejected by the client configuration.
- Browser builds do not call a local/private Supabase endpoint. Without an eligible local stack, development mode falls back to the visible synthetic demo; release mode fails closed/unavailable rather than enabling the fixture.
- Demo report/block operations are device-local synthetic exercises; reports are not sent to a moderator or another device. The migration provisions no moderator and configures no review-time promise or safeguarding contact. Do not present the demo Safety Centre as an operational moderation service.
- Chat is available only in the local synthetic demo for the exact synthetic session and accepted demo connection fixtures. It is disabled for local-Supabase/real accounts. Notifications are also disabled for real/local accounts. No Realtime chat or production messaging service is configured.
- Dating/romance features remain gated off in the prototype; the Day 11 migration seeds the listed teen feature gates as false, but this was not runtime-tested. Profile visibility defaults to restricted and verification is constrained to pending in the schema; these database rules were not runtime-tested.

## Launch blockers and practical fallback

1. Run the migrations and all eight SQL authorization tests against a disposable local Supabase stack with a free Docker/Podman runtime; resolve failures before any real-user or hosted use. Do not point reset/test commands at a hosted project.
2. Obtain a local JDK + Android SDK/Gradle + device/emulator to build/test a debug APK and validate Android viewports, keyboard, offline behavior, image errors, accessibility, and Reduce Motion. No APK exists from this run.
3. Add a real browser/device end-to-end pass for the entire onboarding → Discover → Feed → report/block route. The current successful Jest tests are not an E2E substitute.
4. Review and decide how to remediate the moderate npm advisories without the incompatible Expo 52 downgrade; no dependency changes were made in Day 14.
5. Do not use real student data or enable real-account chat, public uploads, or production signup until PRD/privacy, age/consent, school verification, safety moderation, and database authorization have been reviewed and validated.

For a free web preview, from `apps/mobile/` run:

```sh
cp .env.example .env
npm ci
EXPO_PUBLIC_BACKEND_MODE=demo npm run web -- --host lan
```

A developer with a compatible Expo Go install can separately try `npm start -- --host lan` on the same Wi-Fi and scan its QR; that physical-device route was not tested here. No APK was produced, no cloud build/login is required for the demo, and this prototype is **not** represented as production-ready or store-approved.
