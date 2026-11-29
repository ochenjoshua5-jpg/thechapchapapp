# Day 6 — private profile, settings, and account deletion

Date: 2026-11-29 UTC

Branch: `arena/5a9d0af2-thechapchapapp`

Status: profile/settings screens, owner-scoped profile adapters, migration source, local-demo deletion behavior, and automated app tests are implemented. The database migration, pgTAP tests, and Edge Function have **not** been run against a local Supabase stack in this environment.

## Screens and reference direction

Implemented four human-readable states in `apps/mobile/src/components/profile/` and routed them through `/profile/*`:

- `ProfileOverviewScreen` replaces the session-only My Space page with an owner-only profile, editable details, personal milestones, and Settings/sign-out actions.
- `EditProfileScreen` edits only the display name, sample campus, optional pronouns, short bio, and catalogue interests. A simple initial avatar is shown; profile photo upload is not enabled.
- `SettingsScreen` manages restricted/campus visibility, whether campus/interests may appear on a future card, and two optional in-app notification preferences.
- `DeleteAccountScreen` names the current deletion scope, requires the exact word `DELETE` and a separate acknowledgement, and explains the unapproved safety-evidence proposal.

The screens follow the supplied `my space .png`, `your space.png`, and `settings for you.png` visual direction (lavender surfaces, clear cards, simple controls, explicit confirmation) without copying unsupported reference features. No student photo or screenshot was added to the app or Git.

Intentionally absent: public profile browsing/sharing, profile-view/visitor tracking, “ghost peeking,” online presence, popularity counts/ranks, precise location, read receipts, push delivery, paid analytics, and media uploads. The My Space screen has no post, connection, visitor, or weekly-activity counters. Profile visibility and card fields are stored preferences only; this prototype does not expose a public profile query. The unused `toPublicProfileDTO` projection also omits campus/interests unless their separate explicit preferences are enabled.

## Trusted profile contract

`apps/mobile/src/profile/types.ts` defines the profile DTO and the exact update shape. Both adapters validate at runtime; compile-time TypeScript types are not treated as authorization. `getMyProfile()` and `updateMyProfile(fields)` accept no caller-selected user ID.

In demo mode, profile and preferences stay in account-scoped local storage, and the synthetic demo session is required. In local-Supabase mode, the client calls `get_my_profile()` and `update_my_profile(p_fields)`; both server functions derive the subject from `auth.uid()`. The UI cannot send `user_id`, email, age, role, verification state, presence, visitor history, or arbitrary profile columns. Direct profile writes remain revoked; the SQL RPC repeats the allow-list and validates every value.

| Editable field | Server/runtime rule |
|---|---|
| `display_name` | Trimmed, 1–40 characters, control characters rejected; cannot be blank. |
| `campus_slug` | One of the three existing sample-campus slugs. |
| `pronouns` | Optional `he-him`, `she-her`, or `they-them`. |
| `bio` | Optional, trimmed, at most 200 characters. |
| `interest_slugs` | At most eight distinct values from the existing synthetic catalogue. |
| `profile_visibility` | `restricted` by default; may be explicitly set to `campus`. |
| `show_campus`, `show_interests` | Both default false. These are profile-card preferences, not a public query. |
| `in_app_community_updates`, `in_app_profile_tips` | Both default false; preferences are in-app only. No delivery service is wired. |

Migration: `supabase/migrations/20261129000400_day6_profile_settings.sql`.

`get_my_profile()` is an authenticated owner-only RPC and returns only the profile/preferences allow-list. `update_my_profile(jsonb)` rejects unknown keys (including `user_id`, `age`, `is_verified`, `online_status`, and visitor fields), updates only the current `auth.uid()` row, and returns that same private DTO. SQL authorization tests use separate synthetic owner/other identities and assert that the second user cannot alter the first user's row. UI/repository validation is defense in depth, not the security boundary.

## Private, non-competitive milestones

The profile adapter derives two optional owner-screen milestones from private profile content: “Your story” (a short bio exists) and “Curious mind” (one or more interests are selected). They have no score, rank, comparison, public endpoint, or write API. They are not included in the existing `PublicProfileDTO` projection. They disappear from the view if the underlying profile content is removed.

## Account-deletion contract and limits

The screen confirmation is not a claim that all current/future ChapChap or third-party data has been erased. Scope depends on runtime mode:

- **Offline demo:** removes the device's demo session marker, demo profile/preferences, onboarding/consent progress, and locally saved campus filter. Synthetic catalogue fixtures remain in the app bundle. No Supabase account or remote data is touched.
- **Local Supabase:** the mobile adapter invokes `delete-my-account` with an empty body and no user ID. `supabase/functions/delete-my-account/index.ts` validates the bearer token with Supabase Auth, obtains the user from that verified session, then calls `auth.admin.deleteUser(user.id, false)` using a service-role key available only to the trusted Edge Function environment. For local Supabase, serve this function with `supabase functions serve delete-my-account` after starting the local stack; until it is available, the app shows a safe deletion error rather than claiming success. The existing `profiles.user_id -> auth.users.id ON DELETE CASCADE` relationship removes the current profile row, including its onboarding/consent data and Day 6 settings. Supabase Auth removes the account and its associated refresh-session rows. The app then clears its local session. Never put the service-role key in `apps/mobile` configuration or a client bundle.

The current schema has no account-owned photos/storage objects, posts, matches, chats, or notification-delivery records. Those are **not** included in the implemented deletion contract. No user-owned Storage assets are created by this prototype; if storage or additional product tables are introduced, deletion must be expanded and tested before the feature can claim to cover them. Supabase Auth deletion can fail while owned Storage objects exist. The Edge Function never accepts an ID or email from the client and never places a service-role secret in the mobile bundle.

An already-issued access JWT may remain usable until its expiry even after account deletion removes refresh sessions. The app signs out locally after success; sensitive future operations must not assume deletion alone immediately revokes every outstanding access token. Production token lifetime/session-validation requirements need a separate security review.

### Safety-evidence exception — proposal only, not policy

There is no safety-evidence table, retention workflow, or retention exception implemented here. A possible narrow exception for safety evidence is a **proposal only**; it is **not an approved policy** and must not be presented as one. Any exception to deletion or retention requires legal approval before implementation, including review of its scope, access controls, duration, user notice, and applicable law. No retention period or deletion-time promise is made in this prototype.

## Tests and validation

Automated app tests cover:

- profile field allow-list validation, safe parsing, restricted defaults, and derivation of non-competitive private milestones;
- demo profile persistence and local deletion of demo profile, preferences, onboarding, campus filter, and session;
- local-Supabase RPC argument allow-listing, omission of caller IDs, rejection of forged fields, safe failures, and no-ID Edge Function invocation;
- owner-facing profile, edit, privacy/notification preferences, and the two-part deletion confirmation;
- database test source at `supabase/tests/database/day6_profile_preferences_authorization.test.sql`, including separate-owner update isolation, forged-field rejection, default privacy, and direct-write denial.

`npm run check` in `apps/mobile/` currently passes TypeScript, ESLint, and 25 Jest suites / 122 tests. A temporary `pglast` parser accepted the outer SQL statements in the migration and pgTAP file; this is syntax parsing only, not PL/pgSQL validation, database execution, or an authorization-test result. The pgTAP source, migration execution, Edge Function execution, Supabase Auth deletion, and device/screen-reader behavior are **not** runtime-verified here: this environment lacks Docker/Podman and PostgreSQL. Do not report those database/function checks as passing until run against a local Supabase stack.

The mobile dependency list has no push-notification provider, paid analytics SDK, or visitor-tracking SDK. No such integration was added.

## Upstream guidance reviewed (reference only)

No code was copied and no dependency was added.

- `supabase/supabase` — [Row Level Security guide](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/database/postgres/row-level-security.mdx): grants and policies are separate controls; use explicit grants, fixed `search_path`, authenticated RPCs, and server-side authorization tests.
- `supabase/supabase` — [Managing user data](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/auth/managing-user-data.mdx): user deletion belongs to Auth Admin; service-role access stays server-side; Auth-owned Storage objects can prevent deletion.
- `callstack/react-native-testing-library` — [v14 testing guide](https://github.com/callstack/react-native-testing-library/blob/main/skills/react-native-testing/SKILL.md): prefer user-facing roles and accessible names; component tests do not replace RLS tests.

The existing implementation and design screenshots remain authoritative for ChapChap's visual direction and product guardrails.
