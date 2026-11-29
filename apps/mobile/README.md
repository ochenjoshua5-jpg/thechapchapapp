# ChapChap mobile — Day 4 auth foundation

Expo Router + React Native + TypeScript. This remains a local prototype, not a production-ready student app.

## Included

- **WelcomeFlow**, **AuthMethodPicker**, **SignIn**, and **SignUp** routes follow the supplied `splash .png` and `sign in 1–3.png` hierarchy, dark purple welcome surface, step/progress treatment, email/password form, and clear call-to-action states. The references are not bundled as app assets.
- **Local-only auth modes:** a Supabase email/password adapter when an explicitly local URL and public anon/publishable key are configured; otherwise, a development-only synthetic fixture. Hosted Supabase URLs and service-role/secret keys are rejected.
- **Synthetic fixture:** no password, email, OTP, phone number, server profile, or student record. It is enabled only when React Native `__DEV__` is true (and can be turned off with `EXPO_PUBLIC_DEMO_AUTH=false`). Release bundles cannot enable it through an environment flag.
- **Session lifecycle:** native Supabase sessions use Expo SecureStore. The browser preview refuses Supabase endpoints and stores only the development fixture marker in localStorage. Supabase refresh pauses when the native app backgrounds and resumes when active. Sign-out clears the local session.
- **Route protection:** signed-out sessions are redirected away from the five protected tabs. Auth routes redirect signed-in users into the tabs.
- **Profile boundary:** `profiles` contains only `user_id`, has owner-only RLS, permits authenticated `SELECT` only, and creates rows from `auth.users` with a fixed-search-path trigger. The mobile query accepts no user ID; RLS applies `auth.uid()`.
- Accessible loading, validation, bad-credential, offline/retry, disabled-phone, signup-gated, and session-restore states. Raw provider/SQL error text is not displayed or logged.

## Local setup

Run the app commands from `apps/mobile/`:

```sh
cp .env.example .env
npm ci
npm run check
npm run web -- --host lan
```

The development fixture is available by default in a development build. Use **Continue as synthetic demo account**, then open **My Space** to sign out. Relaunching the development app restores the local fixture session. No real account or network service is needed for this path.

### Optional local Supabase

A local-only configuration and migration are provided in the repository root at `supabase/`:

```sh
supabase start
supabase db reset
supabase test db
supabase status
```

Run those commands from the repository root. They require a locally installed Supabase CLI and a compatible free container runtime. Configure `EXPO_PUBLIC_SUPABASE_URL` and either `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `EXPO_PUBLIC_SUPABASE_ANON_KEY` in the ignored `apps/mobile/.env`; use only a public anon/publishable key. Do not add a service-role/secret key to the app. Hosted Supabase URLs are deliberately refused.

- Android emulator: local Supabase is normally reachable at `http://10.0.2.2:54321`.
- Physical Android device: use the development computer's private LAN IP, not `localhost`.
- Browser builds refuse all Supabase endpoints because this preview has no backend proxy. The development fixture is the supported web preview path; browser code never calls `localhost`, `127.0.0.1`, or a private backend directly.

Local account creation is gated by default. Only after confirming that the local auth configuration is suitable for synthetic testing, set `EXPO_PUBLIC_LOCAL_SIGNUP_ENABLED=true` in the ignored development `.env`. The checked-in local Supabase config disables email confirmation and phone signup for the local stack only; this is not a production auth bypass and does not implement custom OTP. Real-user signup, paid email/SMS delivery, and production verification remain out of scope.

The RLS tests are in `supabase/tests/database/profiles_owner_rls.test.sql`. They cover anonymous denial, owner read, and a second authenticated user's denied cross-read. They require a running local Supabase/Postgres stack and have **not** been executed in this sandbox.

## Routes and tests

- `/` — WelcomeFlow and session resume gate
- `/auth/method` — email/password, disabled phone/SMS, development fixture, sign-up gate
- `/auth/sign-in`, `/auth/sign-up` — local Supabase forms
- `/(tabs)` — Home, Discover, Mukwanos, Chats, My Space; all protected by the auth session gate

Run checks from `apps/mobile/`:

```sh
npm run typecheck
npm run lint
npm test
npm run check
```

Automated tests exercise safe error mapping, local URL/key validation, release fixture denial, synthetic sign-in/out/resume, route gating, signup gating, accessible bad-credential/offline UI, and the existing component/navigation behaviors. They do not substitute for Supabase pgTAP execution or Android screen-reader/device testing.

## Scope and security notes

- ChapChap PRD v3 remains unlocated. No school domain, student verification, age/consent, display name, campus, or other product-specific profile field was invented.
- The screenshots contain phone/SMS and school-verification concepts. Those are intentionally not implemented: no paid SMS, fake OTP, email sender, verification badge, or claim that an account is a student.
- `AuthSession` exposes only an internal user ID and a demo flag. The only profile database column is `user_id`; do not expand it before PRD/privacy review.
- Do not log passwords, session tokens, email addresses, service-role keys, SQL/provider errors, or private profile data.
- Current dependency/security caveats from the SDK 58 baseline still need review: `npm audit` reports 11 moderate findings (no high/critical); `npm audit --omit=dev` reports 3 moderate findings in the Expo fingerprint/minimatch chain, with the rest in test tooling. npm's suggested Expo 52 downgrade is incompatible with this SDK 58 app and was not applied.
- No Android SDK/JDK, ADB, Supabase CLI, Docker/Podman, or PostgreSQL client was available in the Day 4 sandbox. Local Supabase, migration/RLS execution, Android build, and device accessibility remain unverified.
