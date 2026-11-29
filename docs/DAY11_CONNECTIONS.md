# Day 11 — Mukwanos and community connection requests

Status: implementation complete on the Day 11 branch. PRD v3 and its terminology glossary remain unavailable; the explicit user scope defines Mukwanos here as accepted, non-romantic community connections. Do not treat this slice as dating, a match, or permission to message.

## Scope shipped

- `supabase/migrations/20261129000700_day11_community_connections.sql` adds an RLS-forced request table and protected retry ledger with no client table grants. Clients cannot read or write either table directly; authenticated actions use four narrowly granted RPCs.
- `request_community_connection`, `accept_community_connection`, and `reject_community_connection` derive the actor from `auth.uid()`. `get_my_community_connections` returns only the caller's accepted list, incoming/outgoing pending requests, and bounded campus candidates.
- Requests require both people to have an active profile, completed onboarding, accepted the current existing consent version, a display name, and `profile_visibility = 'campus'`. Both profiles must share a non-null campus. These are existing server-owned fields; no age, school-verification, guardian, message, or PRD-specific field/rule is inferred.
- Self-requests fail. A unique pair index prevents duplicates in either direction. Repeating the same request or retry key does not create another row. A reciprocal request does not silently accept; the existing recipient must use the explicit accept action.
- Only the recipient can accept or decline a pending request. Acceptance rechecks both profiles and both block directions. Blocked pairs are omitted from candidate and request/accepted lists, and neither user can start or accept a connection while the block exists. The existing block table's insert path also locks the same profile pair as request/accept, serializing a concurrent new block against connection creation. Declining does not create a Mukwanos entry.
- A declined pair remains closed to new requests in this build; repeating the original sender's request returns the declined state instead of reopening it. This is a conservative anti-repeat decision pending PRD review.
- Stable action results are recorded per authenticated actor and UUID idempotency key. Reusing a key for a different operation/payload conflicts. Pair-level uniqueness also prevents duplicate request rows when a client retries with a new key.
- `apps/mobile/src/connections/` defines the typed repository boundary, authenticated Supabase adapter, fail-closed adapter, and a fictional-only local demo adapter. The shared runtime selects the correct adapter alongside the other data repositories.
- `apps/mobile/src/components/MukwanosScreen.tsx` replaces the placeholder with an accepted-connections list/empty state, request-inbox accept/decline controls, sent-request state, and same-campus candidate requests. Rows use initials and compact status labels informed by the Drive list reference; no last-message preview, online status, chat thread, icebreaker, romantic copy, photo, or DM action is shown. The active/empty chat references were inspected as layout cues only, not adopted as messaging requirements.

## Romantic and dating hard gates

The migration stores `dating_swipe`, `dating_like`, `dating_match`, and `super_nkusiimye` flags for the teen community mode. They default false, and a database CHECK constraint forbids turning any teen flag true. An internal, ungranted guard raises `42501` for false romantic feature flags and fails closed for any mode name beginning with `teen`. The private schema is not in the exposed Supabase API schemas. No public romantic action RPC or mobile repository method exists, so a modified client has no action endpoint to invoke.

No Super Nkusiimye counter or daily cap is implemented. The two-per-day limit is only a possible future adult-only rule, subject to separate Ugandan legal/privacy and current app-store-policy review. No adult romantic feature is enabled or supported by this migration.

## Reference review

- The Drive chat-list, active-thread, and empty-thread screenshots were visually reviewed. Only list-row spacing, initials/avatar treatment, and calm empty-state hierarchy informed the screen.
- Focused GitHub source review covered [Mastodon](https://github.com/mastodon/mastodon) for owner-scoped follow-request transitions and block-related cleanup, [HumHub](https://github.com/humhub/humhub) for explicit friendship states and duplicate handling, [Matrix Synapse](https://github.com/matrix-org/synapse) for serialized membership mutation tests, and [Bluesky Social App](https://github.com/bluesky-social/social-app) for mutation success/failure testing. These are reference patterns only. No code was copied, no package was added, and none of their product mechanics were imported.
- See `docs/REFERENCES.md` for the review scope and guardrails. It is not a security, licensing, legal, or product audit.

## Validation

- `cd apps/mobile && npm run check`: **pass** — TypeScript, ESLint, and 33 Jest suites / 187 tests. The new tests cover runtime wiring, safe DTO projection, demo idempotency/persistence, self/duplicate/block behavior in the fixture, Mukwanos empty state, request/accept/decline flows, and duplicate-submit prevention.
- `cd apps/mobile && npx expo export --platform web`: **pass** — Expo/Metro bundled the app and emitted the Mukwanos web route.
- `supabase/tests/database/day11_community_connections_authorization.test.sql`: **61/61 assertions passed** in the current disposable PGlite replay of migrations 001–008 with mocked Supabase Auth roles and lightweight pgTAP-compatible assertion shims. The Day 12 migration revokes direct `user_blocks` table writes, so the regression test now exercises the validated safety block RPC. This exercises SQL and policies in PGlite but is **not** native Supabase/Postgres or the pgTAP extension.
- Native `supabase db reset` / `supabase test db` remain unavailable in this workspace because Supabase CLI, PostgreSQL, Docker, and Podman are absent. Run the migration and committed suite on a full local Supabase stack before any release.
- No production, legal-compliance, school-authorization, or safeguarding-readiness claim is implied.
