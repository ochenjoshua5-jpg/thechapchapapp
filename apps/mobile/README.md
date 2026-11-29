# ChapChap mobile — Day 3 offline backend + Day 4 auth foundation

Expo Router + React Native + TypeScript. This remains a local prototype, not a production-ready student app.

## Included

- **Offline-first data boundary:** screens use a typed `BackendRepository` with `demo`, optional `local-supabase`, and a fail-closed `unavailable` configuration state. One runtime selection drives both data and auth modes.
- **Deterministic demo catalogue:** synthetic campus options for Bweyogerere, Namugongo, and Lugazi; generic interests and groups; and explicitly fictional sample-member cards. A campus filter is stored only on the device. No real student records are used.
- **Visible demo state:** every `AppShell` screen shows a `DEMO MODE · SYNTHETIC FIXTURES` banner. Discover labels made-up people as fictional; the demo repository makes no Supabase/fetch calls.
- **Optional local Supabase:** typed queries read a small versioned catalogue only. Static catalogue tables are RLS-enabled/read-only to `anon` and `authenticated`; synthetic members are separate from auth users and private `profiles`.
- **WelcomeFlow**, **AuthMethodPicker**, **SignIn**, and **SignUp** routes follow the supplied screenshot hierarchy. Phone/SMS OTP and school verification are not implemented.
- **Local-only auth:** local Supabase email/password is available only with a local URL and public anon/publishable key; otherwise the development-only synthetic fixture is used. Hosted Supabase URLs and service-role/secret keys are rejected.
- **Session lifecycle:** native Supabase sessions use Expo SecureStore. The browser preview refuses Supabase endpoints and stores the development fixture marker in localStorage. Supabase refresh pauses in the background and resumes on foreground. Sign-out clears the local session.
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

Install JavaScript dependencies once; after that, the demo data and synthetic fixture account require no internet or Supabase service at runtime. Use **Continue as synthetic demo account**, then open **My Space** to sign out. Relaunching the development app restores the local fixture session and campus filter. An Expo development preview still serves its bundle from the local development computer; no external backend is called.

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

To use local Supabase from a native development build, switch to `EXPO_PUBLIC_BACKEND_MODE=local-supabase` and set `EXPO_PUBLIC_SUPABASE_URL` plus either `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `EXPO_PUBLIC_SUPABASE_ANON_KEY` in ignored `apps/mobile/.env`. Use only a public anon/publishable key; never add a service-role/secret key to the mobile app. Hosted Supabase URLs are deliberately refused.

- Android emulator: local Supabase is normally reachable at `http://10.0.2.2:54321`.
- Physical Android device: use the development computer's private LAN IP, not `localhost`.
- Browser builds reject all Supabase endpoints because this preview has no backend proxy; browser code never calls a local/private backend directly.
- If local Supabase is requested but unavailable in a development build, the app falls back to demo fixtures with a visible configuration notice. Demo mode remains the recommended no-network path.

Local account creation is gated by default. Only after confirming the local auth configuration is suitable for synthetic testing, set `EXPO_PUBLIC_LOCAL_SIGNUP_ENABLED=true` in the ignored development `.env`. The checked-in local Supabase config disables email confirmation and phone signup for the local stack only; this is not a production auth bypass and does not implement custom OTP. Real-user signup, paid email/SMS delivery, and production verification remain out of scope.

Database tests are in `supabase/tests/database/`. `day3_catalog_readonly.test.sql` checks catalog reads and anonymous write denial. `profiles_owner_rls.test.sql` covers anonymous denial, owner read, and a second authenticated user's denied cross-read. They require a running local Supabase/Postgres stack and have **not** been executed in this sandbox.

## Routes and checks

- `/` — WelcomeFlow and session resume gate
- `/auth/method` — email/password, disabled phone/SMS, development fixture, sign-up gate
- `/auth/sign-in`, `/auth/sign-up` — local Supabase forms
- `/(tabs)` — Home, Discover (sample groups/members), Mukwanos, Chats, My Space; protected by the auth session gate

Run checks from `apps/mobile/`:

```sh
npm run typecheck
npm run lint
npm test
npm run check
EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web
```

The export is a bundle check; interactive demo auth is intentionally gated by `__DEV__` and should be exercised through the development server. Automated tests cover explicit demo-mode selection, offline fixture reads, local campus preference persistence, safe local Supabase parsing, accessible Discover filters and retry state, session behavior, route gating, and auth error mapping. They do not substitute for Supabase pgTAP or Android/device screen-reader testing.

## Scope and security notes

- ChapChap PRD v3 remains unlocated. The Day 3 fictional-member display names and campus/group catalogue are synthetic content explicitly scoped to demo cards; they are not real student records or new auth/profile fields. No school domain, student verification, age/consent, phone, or private profile field was inferred.
- The screenshots contain phone/SMS and school-verification concepts. Those are intentionally not implemented: no paid SMS, fake OTP, email sender, verification badge, or claim that an account is a student.
- `AuthSession` exposes only an internal user ID and a demo flag. The only private profile database column is `user_id`; do not expand it before PRD/privacy review.
- `.env`/local Supabase env files and local/private seed files are ignored. The checked-in migration contains only public synthetic examples. Do not log passwords, session tokens, email addresses, service-role keys, SQL/provider errors, or private profile data.
- Current dependency/security caveats from the SDK 58 baseline still need review: `npm audit` reports 11 moderate findings (no high/critical); `npm audit --omit=dev` reports 3 moderate findings in the Expo fingerprint/minimatch chain, with the rest in test tooling. npm's suggested Expo 52 downgrade is incompatible with this SDK 58 app and was not applied.
- No Android SDK/JDK, ADB, Docker, Podman, or PostgreSQL client was available in this sandbox. Local Supabase migration/RLS execution, Android build, and device accessibility remain unverified.
