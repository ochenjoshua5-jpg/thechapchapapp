# Day 4 — safe auth/session and profile boundary

Date: 2026-11-29 UTC
Branch: `arena/190aee86-thechapchapapp`
Status: implementation and app-level tests complete; local Supabase execution/device checks remain blocked by missing tools.

## Implementation outcome

The Day 4 vertical slice is in `apps/mobile/` and starts at a polished WelcomeFlow. The four Drive references (`splash .png`, `sign in 1.png`, `sign in 2.png`, `sign in 3.png`) were visually inspected. Their purple-on-dark welcome, staged auth layout, method choice, password field and large progress/CTA treatments inform the UI. Phone SMS/OTP, school verification, and the reference's verification-code screen were not implemented: no paid SMS, custom/fake OTP, paid SMTP, or unsupported verification claim was added.

- Welcome and existing-account CTAs enter a session-aware auth flow.
- AuthMethodPicker presents local email/password, a clearly unavailable phone/SMS method, and a synthetic local fixture in development.
- SignIn/SignUp screens have validation, busy state, accessible alert/status copy, useful bad-credential feedback, offline retry guidance, and explicit signup gating.
- Supabase Auth uses `signInWithPassword`, `getSession`, auth-state changes, and local-scope sign-out. Native refresh is paused in background and resumed on foreground. Native Supabase sessions persist with SecureStore; the browser preview stores only its development fixture marker in localStorage.
- A compile-time `__DEV__` check gates the synthetic fixture; the environment variable can disable it but cannot enable it in a release bundle. The fixture contains no password, OTP, profile database row, email, school identity, or real-user data.
- Hosted Supabase URLs and service-role/secret keys are refused. The client takes only an anon/publishable key and is configured for a developer-controlled local endpoint.
- Signed-out tab access and signed-in access to auth routes are redirected. My Space exercises sign-out and requests only the caller's own minimal profile in Supabase mode.

## Minimal profile and authorization

The migration `supabase/migrations/20261129000100_profiles_owner_only.sql` creates only `profiles.user_id uuid`, keyed to `auth.users(id)`. It adds an owner-only `SELECT` policy using `auth.uid()`, grants `SELECT` to `authenticated`, grants no profile table access to `anon`, and provides no client insert/update/delete privileges. A fixed-search-path trigger creates the row after auth-user creation. The app profile query takes no user ID from UI input and relies on RLS.

`supabase/tests/database/profiles_owner_rls.test.sql` uses synthetic auth subjects and pgTAP assertions for:

1. anonymous table read is denied;
2. an authenticated owner sees their single row;
3. another authenticated user cannot read the owner's row; and
4. that second user sees only their own row.

The local Supabase runtime, migration and pgTAP suite were **not executed**: the Supabase CLI was available via `npx`, but this sandbox had no Docker/Podman runtime or PostgreSQL client. The CLI/config/startup attempt and fallback are recorded in `docs/DAY3_BACKEND.md`. These are test artifacts, not a claim that database authorization has passed. Route guards are UI access control only; the SQL RLS is the server-side boundary.

## Local account/signup policy

- Default developer fallback: `EXPO_PUBLIC_BACKEND_MODE=demo` and `EXPO_PUBLIC_DEMO_AUTH=true` in `.env.example`; the fixture still requires `__DEV__ === true`. Its local marker persists across restart, and sign-out removes it.
- Optional local Auth: point the app at a loopback/private LAN Supabase URL and supply only the public anon/publishable key. Browser builds refuse all Supabase endpoints because the preview has no backend proxy; the Arena web preview uses the local fixture and never calls a local backend directly.
- New-account creation is off by default; `EXPO_PUBLIC_LOCAL_SIGNUP_ENABLED=true` works only in a development build. The checked-in local `supabase/config.toml` disables email confirmations and phone signup for the local stack, not for production. If the local project is configured to require email confirmation, the app directs the tester to that local test inbox and does not generate/send a code. Real signup/confirmation delivery remains gated until reviewed.
- No `.env` file, service-role key, password, auth token, or student data was added to Git.

## Top 10 GitHub reference guide used for Day 4

This is a Day 4 relevance shortlist selected from the existing 15-repository metadata/README audit in `docs/REFERENCES.md`, not a claim of an objectively ranked global top 10 or a fresh security review. No upstream source was copied or vendored.

| Repository | Day 4 pattern applied or deliberately deferred |
|---|---|
| [supabase/supabase-js](https://github.com/supabase/supabase-js) | Email/password Auth, persisted session, auth-state subscription and local sign-out API; no service-role key in client code. |
| [supabase/cli](https://github.com/supabase/cli) | Local-only config, versioned SQL migration and pgTAP test layout; runtime execution still pending. |
| [supabase/supabase](https://github.com/supabase/supabase) | Postgres/RLS-first authorization: explicit grants plus an `auth.uid()` owner policy, with client/UI checks treated as secondary. |
| [react/react-native](https://github.com/react/react-native) | Native controls, accessibility semantics and foreground/background lifecycle handling. |
| [expo/expo](https://github.com/expo/expo) | SDK-compatible Expo Router and SecureStore integration; `expo-secure-store` added with the SDK-matched package version. |
| [expo/examples](https://github.com/expo/examples) | Reference-only for Expo-specific wiring; no sample project or unreviewed auth code copied. |
| [react-navigation/react-navigation](https://github.com/react-navigation/react-navigation) | Protected navigation state/redirect patterns applied at Expo Router group layouts; no parallel navigator added. |
| [callstack/react-native-testing-library](https://github.com/callstack/react-native-testing-library) | Tests exercise user-visible disabled, loading/error, sign-in/out/resume and route-policy behavior. |
| [TanStack/query](https://github.com/TanStack/query) | Loading/error/retry principles informed feedback states; the dependency was deliberately not added for this small auth slice. |
| [bluesky-social/social-app](https://github.com/bluesky-social/social-app) | Denial-first/safety-oriented UI reference only; no social-feed code or policy was imported into auth. |

## Validation and pending acceptance

Implemented Jest coverage includes runtime-key/URL rejection, production fixture denial, local Supabase adapter behavior, safe bad-credential/offline mapping, synthetic sign-in/out/resume, protected-route decisions, accessible auth error states, phone/SMS unavailability, signup gating, and sign-out from My Space. The test mock replaces Lucide ESM icons only under Jest; the application bundle uses the real package.

The latest full app check, run after the Day 3 repository/screens were added, passes: typecheck and lint pass, and Jest reports 16 suites / 61 tests. `EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web` also succeeds. `npx expo install --check` could not reach the Expo package service because the TLS connection closed; `expo-secure-store@~58.0.3` was confirmed available from npm and matches the SDK 58 package line. Supabase CLI migration/pgTAP, Android build, hardware back behavior, TalkBack/VoiceOver, and device screenshot comparison remain pending. Do not mark these unrun checks as passed.

The unresolved ChapChap PRD v3 remains a blocker for product-specific profile fields, school domains, consent, age/verification and real-student signup. No product profile/consent/verification fields were inferred from the screenshots.
