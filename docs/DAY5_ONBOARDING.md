# Day 5 — resumable onboarding and consent boundary

Date: 2026-11-29 UTC

Branch: `arena/2b5aeb21-thechapchapapp`

Status: app implementation and app-level checks complete; the SQL migration/pgTAP suite is authored but not executed because this sandbox has no container runtime.

## Outcome

Added six post-auth onboarding screens: `CampusSelect`, `AgeConsentGate`, `ProfileSetup`, `InterestPicker`, `PrivacySetup`, and `WelcomeComplete`. Their visual direction follows the five supplied Drive screenshots (campus cards, age/consent layout, synthetic avatar placeholder, interest/privacy cards, and a welcome finish) while honoring the stricter product/security instructions:

- Campus choices are limited to the synthetic Bweyogerere, Namugongo, and Lugazi catalogue. No student/admission number or official-roster claim is shown.
- The age/consent step does **not** ask for age or date of birth and does not claim to verify age. It states that no age check or school verification exists in this prototype and records only acceptance of the versioned onboarding notice.
- Profile setup accepts a 1–40 character display name, an optional listed pronoun, and an optional 200-character bio. A drawn icon is the only profile image placeholder; no camera, upload, or real portrait is accepted.
- Interests come from the existing eight-item synthetic catalogue; no free-text interest is stored.
- Privacy defaults to `restricted`. The optional campus-only choice is limited to the illustrated design direction; no online-status, location-sharing, or public-search setting is introduced. No public-profile query is enabled in this prototype.
- Welcome says verification is **Pending** and explicitly states that no authorized school workflow exists. It does not show the reference's fake verification badge.

The screenshots were design references only. No screenshot or student image was added to the app or Git.

## Resume and repository boundary

- A signed-in user is routed through the onboarding-state gate before entering tabs. A saved `onboarding_step` returns to that screen after a session restore or later sign-in; completed accounts go to tabs.
- The demo repository stores progress locally under a synthetic account-scoped SecureStore/localStorage key. It has no network or server authority.
- The optional local-Supabase adapter calls `get_my_onboarding_state`, `save_my_onboarding_step`, and `complete_my_onboarding`. It sends no user ID; Postgres derives the subject from `auth.uid()`.
- Signup controls remain Day 4's development/local configuration gates. This work adds no signup bypass, phone OTP, paid SMS, or paid email delivery.

## Persisted fields and authorization

Migration `supabase/migrations/20261129000300_day5_onboarding.sql` adds these owner-private fields to `profiles`:

| Field | Server rule |
|---|---|
| `campus_slug` | Foreign key and allow-list: Bweyogerere, Namugongo, Lugazi. |
| `onboarding_step` / `onboarding_completed_at` | Explicit step allow-list; prerequisites checked before saving or completing. |
| `consent_state`, `consent_version`, `consent_accepted_at` | `pending` or accepted current version `chapchap-onboarding-notice-v1`; timestamp is generated server-side. |
| `display_name` | Trimmed, non-empty, maximum 40 characters, control characters rejected. |
| `pronouns` | Optional `he-him`, `she-her`, or `they-them`. |
| `bio` | Optional, maximum 200 characters. |
| `interest_slugs` | At most the eight existing synthetic catalogue values, no duplicates. |
| `profile_visibility` | `restricted` by default, or explicit `campus`. |
| `verification_status` | Default and database constraint are **only** `pending`. |

There are no profile columns or RPC fields for age, DOB, phone, student ID, guardian details, roster evidence, campus role, `is_verified`, or client-set verification status. The onboarding save RPC rejects any unrecognized JSON key and validates each value in SQL; direct profile writes remain revoked. RPCs use `SECURITY DEFINER` with an empty fixed `search_path`, require an authenticated subject, and derive the target row from `auth.uid()`.

The status constraint intentionally prevents even a privileged SQL update to `verified` in this migration. A real authorized school workflow would require separate product/legal/school review and an explicit schema/authorization change; none is present here.

`PublicProfileDTO` is built by explicit field projection only (`displayName`, optional pronouns/bio, campus slug, selected interests). Restricted or incomplete profiles produce no DTO. It contains no account ID/email, consent, age, visibility, or verification fields. The mapper is tested, but the app does not expose a public-profile endpoint/query.

The consent checkbox is a versioned prototype onboarding notice, **not a legal Terms of Service or an approved age-verification process**. Current-version state and server acceptance time are persisted; no age value is collected or stored.

## Negative/security tests

- `apps/mobile/src/onboarding/__tests__/validation.test.ts` rejects age, DOB, email, role, and verification inputs, validates bounded fields, confirms restricted profiles return no public DTO, and checks the public projection has only approved keys.
- `apps/mobile/src/onboarding/__tests__/localSupabaseRepository.test.ts` confirms writes omit user ID and private/forbidden fields, and rejects forged age/verification inputs before RPC.
- `apps/mobile/src/onboarding/__tests__/demoRepository.test.ts` covers account-scoped persistence/resume, restricted/pending defaults, prerequisites, and malformed local status rejection.
- `apps/mobile/src/components/onboarding/__tests__/OnboardingFlow.test.tsx` exercises the six screens, absence of DOB/age inputs, consent gating, persisted campus/profile/interests, restricted default, resume, and pending-only welcome.
- `supabase/tests/database/day5_onboarding_authorization.test.sql` uses synthetic `@example.test` identities. It asserts restricted/pending defaults, absence of age/role/student fields, validated persistence and completion, rejects client-supplied age/role/verification JSON keys, denies direct verification updates, and denies the private RPC to anon.

The SQL tests are committed as test source only; they are **not a passing database test result**.

## Relevant reference patterns

This implementation follows the existing due-diligence notes in `docs/REFERENCES.md` and the offline/local-Supabase boundary in `docs/DAY3_BACKEND.md`; no upstream source was copied and no dependency was added.

- `supabase/supabase-js`: typed repository calls to authenticated RPCs; never put a service-role key in the app.
- `supabase/supabase` and `supabase/cli`: server-side validation, explicit grants/RLS, versioned migration and pgTAP negative tests.
- `react/react-native` and `callstack/react-native-testing-library`: accessible controls and user-visible onboarding/resume tests.
- Expo Router/session patterns remain consistent with Day 4; route guards supplement, never replace, database authorization.

## Validation

Passed in `apps/mobile/`:

- `npm run check` — TypeScript, ESLint, and Jest; 21 suites / 89 tests passed.
- `EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web` — web export completed.
- `git diff --check` — passed.
- `npx --yes supabase@3.4.0 config validate` — `supabase/config.toml is valid`.

Not run: `supabase db reset`, local migration application, and `supabase test db`. As recorded in `docs/DAY3_BACKEND.md`, Docker/Podman and PostgreSQL are absent in this environment. Do not represent SQL/pgTAP authorization as runtime-verified until those tests run against a local Supabase stack. Device, screen-reader, and manual screenshot checks were also not run.
