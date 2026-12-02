# Day 3 — offline-first backend boundary

Date: 2026-11-29 UTC

## Outcome

The app has a typed `BackendRepository` with two supported data modes: `demo` and optional `local-supabase`. An explicit `EXPO_PUBLIC_BACKEND_MODE=demo` selects the offline fixture path and development-only guest auth. If local Supabase is requested but is not configured or accepted, development builds fall back to the offline path. Guest auth remains disabled in release builds.

`DemoBackendRepository` reads bundled campus, interest, and group catalogue entries. It does not make fetch/Supabase calls. The chosen campus filter persists only in local SecureStore on native or browser localStorage; it is not written to an account/profile row. Guest access is presented without a backend-mode banner. Local Supabase reads `campuses` and `interests` directly and uses the `discover_community` RPC for curated groups. `community_members` is a separate, read-only directory table that the current mobile discovery screen does not query; discovery never scans `auth.users` or `profiles`.

The catalogue includes Bweyogerere, Namugongo, and Lugazi campus options, interests, curated groups, and static directory entries. Directory rows are separate from authenticated accounts and do not verify school identity. No real student records, age, verification, phone, or private profile fields are included.

## Local Supabase attempt (45-minute limit)

The attempt stayed under the 45-minute cap. No paid container product was installed or purchased. The npm-distributed CLI was available, but the sandbox had no container runtime and could not reach Debian package mirrors to install free Podman. The Supabase stack could not be started; local execution was stopped and offline fixture mode was selected rather than blocking the app.

| Command / attempt | Result |
|---|---|
| `npx --yes supabase@latest --version` | Succeeded; CLI version `3.4.0` was available from npm. |
| First `npx --yes supabase@latest start` | Failed before container startup: `inbucket in supabase/config.toml is no longer supported. Use local_smtp instead.` |
| `npx --yes supabase@latest config validate` (before config fix) | Failed with 1 config error and 2 deprecation warnings. Replaced `[inbucket]` with `[local_smtp]`, `auth.email.enable_signup` with `auth.email.enabled`, and `auth.sms.enable_signup` with `auth.sms.enabled`. |
| `sudo -n apt-get update` | Debian mirror fetches failed with connection errors; package indexes were not refreshed. The command printed warnings despite returning exit code 0. |
| `sudo -n apt-get install -y podman` | Failed: `E: Unable to locate package podman`. No Podman package was installed. |
| `npx --yes supabase@latest config validate` (after config fix) | Succeeded: `supabase/config.toml is valid`. |
| `npx --yes supabase@latest start` (after config fix) | Failed: `docker: command not found (podman also not found)`. No Supabase containers or images were started. |

`docker`, `podman`, `nerdctl`, `containerd`, and `psql` were absent at preflight. The remaining time was not spent attempting a paid product, privileged daemon, or unsupported image-registry workaround. The selected fallback is explicit and test-covered: `EXPO_PUBLIC_BACKEND_MODE=demo`.

## Run the offline demo

Install JavaScript dependencies once, then the app's demo data needs no internet connection or Supabase service:

```sh
cd apps/mobile
cp .env.example .env
npm ci
EXPO_PUBLIC_BACKEND_MODE=demo npm run web -- --host lan
```

For a web bundle/export check:

```sh
EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web
```

This is a compile/export check only; release bundles still disable the development guest session. Verify the offline path via `expo start` in a development build. The offline backend returns local catalogue entries and stores only the selected campus preference locally. It does not call a hosted Supabase URL, local backend, or network service. On a physical phone, Expo's development bundle still needs a local connection to the development computer; the catalogue data itself has no backend/network dependency.

## Optional local Supabase lifecycle

The local stack is optional and requires the developer to install a compatible **free** container runtime (for example Podman) and Supabase CLI. Never install/buy a paid runtime for this task. From the repository root:

```sh
npx --yes supabase@3.4.0 start
npx --yes supabase@3.4.0 db reset
npx --yes supabase@3.4.0 status
npx --yes supabase@3.4.0 test db
npx --yes supabase@3.4.0 stop
```

- `start` starts the local services; `status` shows local URLs and local public keys.
- `db reset` is destructive to the **local** database: it recreates the schema and replays versioned migrations. It does not change a hosted project.
- `test db` runs the database pgTAP suite against the local database.
- `stop` stops local services. Start/reset/test were not executed successfully in this sandbox because Docker/Podman is unavailable.

To switch a native development build to local Supabase, set `EXPO_PUBLIC_BACKEND_MODE=local-supabase`, use the correct loopback/private-LAN URL for the device, and place only the public anon/publishable key in ignored `apps/mobile/.env`. The mobile app rejects hosted URLs and service-role/secret keys. The browser preview intentionally falls back to demo because it has no backend proxy. Local signup stays off unless explicitly enabled for development.

Schema and static seed data are versioned here:

- `supabase/migrations/20261129000100_profiles_owner_only.sql` — Day 4's minimal owner-only `profiles.user_id` row and policy.
- `supabase/migrations/20261129000200_day3_synthetic_catalog.sql` — campuses, interests, groups, community members, read-only grants, and RLS policies.
- `supabase/migrations/20261129000300_day5_onboarding.sql` — owner-scoped resumable onboarding, versioned notice acceptance, allow-listed field RPCs, restricted visibility default, and pending-only verification constraint. See `docs/DAY5_ONBOARDING.md`; migration and pgTAP execution remain unverified without a local container runtime.
- `supabase/tests/database/day3_catalog_readonly.test.sql` — catalogue read access and anonymous write-denial tests.
- `supabase/tests/database/profiles_owner_rls.test.sql` — anonymous, owner, and cross-user profile access tests.
- `supabase/tests/database/day5_onboarding_authorization.test.sql` — authorization tests for onboarding field allow-lists, consent persistence, restricted defaults, and self-verification denial; execution remains pending.

`apps/mobile/.gitignore` excludes local `.env` files (except `.env.example`). The root `.gitignore` excludes Supabase `.temp`/`.branches`, local env files, and the local/private `seed.sql` variants. The checked-in migrations define catalogue entries only, never a secret seed dump.

## Top 10 relevant GitHub repository patterns

This is the Day 3 relevance shortlist derived from the repository metadata/README audit in `docs/REFERENCES.md`, not a global ranking or a fresh security review. No upstream code was copied or vendored, and no new dependency was added for these patterns.

| Repository | Pattern applied or deliberately deferred |
|---|---|
| [supabase/supabase-js](https://github.com/supabase/supabase-js) | The local client is behind a typed repository boundary; one client is shared by auth and catalogue queries. Only public client keys are accepted. |
| [supabase/cli](https://github.com/supabase/cli) | Local-only configuration, versioned migrations, resettable local schema, and database test layout. CLI config was validated; the container stack could not start. |
| [supabase/supabase](https://github.com/supabase/supabase) | Postgres is authoritative for the optional local mode; catalogue grants are read-only and RLS is explicit. Directory rows are separate from auth/profile tables. |
| [expo/expo](https://github.com/expo/expo) | `EXPO_PUBLIC_BACKEND_MODE` is read via direct statically inlinable env references; Expo Router remains the app shell. |
| [expo/examples](https://github.com/expo/examples) | Expo-specific wiring is reference-only; no unreviewed starter auth/data layer was copied. |
| [react/react-native](https://github.com/react/react-native) | Campus and interest filters use labeled, minimum-size native controls, with loading, empty, error, and retry states. |
| [react-navigation/react-navigation](https://github.com/react-navigation/react-navigation) | Existing tab route state is preserved; the repository boundary does not add a parallel navigator. Verify upstream license before any future code reuse. |
| [callstack/react-native-testing-library](https://github.com/callstack/react-native-testing-library) | Tests exercise visible filters, catalogue data, persistence, and safe failure behavior. |
| [TanStack/query](https://github.com/TanStack/query) | Loading/retry/caching principles inform the small catalogue screen; the dependency was not added for six static groups. |
| [bluesky-social/social-app](https://github.com/bluesky-social/social-app) | Only safe content decomposition is a reading reference; this slice has no public feed, live messaging, user-generated data, or imported social mechanics. |

## Validation and limits

`npm run check` passes: typecheck and lint pass, and Jest reports 16 suites / 61 tests. `EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web` also succeeds. Tests cover explicit offline-mode selection, development-only guest-session gating, no-network catalogue reads, local campus preference persistence, local Supabase DTO parsing, non-sensitive backend errors, and accessible campus/interest filtering.

The Supabase config parser passes with CLI `3.4.0`, but SQL migration execution and pgTAP are **not verified** because the stack could not start. `git diff --check` passed; the targeted secret scan found no embedded service-role/key/password patterns, and ignore checks confirmed that local app/Supabase env files plus private seed files are ignored while `.env.example` remains the template. No Android device, Android build, screen reader, or hardware back behavior was validated. PRD v3 is still missing; no real-student signup, profile fields, school verification, or production data was invented.
