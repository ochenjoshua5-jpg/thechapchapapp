# Day 9 — minimum safe UGC data and API

Status: text/poll storage, Postgres RPCs, RLS, idempotency, and typed local-Supabase adapter implemented. Date: 2026-11-29 UTC. No feed/composer UI or staffed moderation operation is added in this backend slice.

## GitHub sector review — top 10 relevant repositories

Repository metadata/star counts were retrieved from GitHub's REST API on 2026-11-29 UTC; source files were inspected through the GitHub Contents API. The list is selected for high adoption across community/social UGC and the Postgres/Supabase API/security/testing stack, then ordered by the returned star snapshot. It is not a global ranking of all GitHub repositories or a full security audit. Star counts are a changing popularity signal. License metadata was read, not legally audited. No code was copied and no dependency was added.

| # | Repository | Stars snapshot | Source reviewed | Guidance applied |
|---:|---|---:|---|---|
| 1 | [supabase/supabase](https://github.com/supabase/supabase) | 115,617 | [Postgres RLS guide](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/database/postgres/row-level-security.mdx) | Treat grants and RLS as separate controls; every exposed table gets explicit privileges and policies. Test via the database test path when a native stack is available. |
| 2 | [mastodon/mastodon](https://github.com/mastodon/mastodon) | 50,591 | [Status model](https://github.com/mastodon/mastodon/blob/main/app/models/status.rb), [poll vote controller](https://github.com/mastodon/mastodon/blob/main/app/controllers/api/v1/polls/votes_controller.rb) | Keep content ownership/visibility and timestamps in the data model; authorize visibility before poll actions. Mastodon's federation/media surface is out of scope. |
| 3 | [discourse/discourse](https://github.com/discourse/discourse) | 48,139 | [PostCreator](https://github.com/discourse/discourse/blob/main/lib/post_creator.rb), [queued-post review model](https://github.com/discourse/discourse/blob/main/app/models/reviewable_queued_post.rb) | Separate post creation from pending review and keep approval actions staff-controlled; do not assume user content is public immediately. |
| 4 | [PostgREST/postgrest](https://github.com/PostgREST/postgrest) | 27,769 | [Functions as RPC](https://github.com/PostgREST/postgrest/blob/main/docs/references/api/functions.rst) | Use narrow POST RPC functions for multi-row, validated writes; function execution follows database role privileges. |
| 5 | [forem/forem](https://github.com/forem/forem) | 22,839 | [PollVotesController](https://github.com/forem/forem/blob/main/app/controllers/poll_votes_controller.rb) | Require authentication, derive the voter from the session, validate selected options, and make retries safe at the persistence boundary. |
| 6 | [bluesky-social/social-app](https://github.com/bluesky-social/social-app) | 18,420 | [FeedCard](https://github.com/bluesky-social/social-app/blob/main/src/components/FeedCard.tsx) | Keep feed-card projection/presentation modular. This is a client-rendering reference, not an authorization source; no feed UI is added today. |
| 7 | [NodeBB/NodeBB](https://github.com/NodeBB/NodeBB) | 15,253 | [Internal post creation](https://github.com/NodeBB/NodeBB/blob/master/src/posts/create.js) | Treat author identity and timestamps as server-side values in the creation service; do not accept a client-selected author. The method is internal to NodeBB. |
| 8 | [LemmyNet/lemmy](https://github.com/LemmyNet/lemmy) | 14,693 | [Post vote API](https://github.com/LemmyNet/lemmy/blob/main/crates/api/api/src/post/like.rs) | Bind actions to the authenticated local user and check eligibility/context before changing a vote. Federation and ranking features are not copied. |
| 9 | [misskey-dev/misskey](https://github.com/misskey-dev/misskey) | 11,411 | [Poll vote endpoint](https://github.com/misskey-dev/misskey/blob/develop/packages/backend/src/server/api/endpoints/notes/polls/vote.ts) | Check authentication, visibility, poll existence, option validity, and an existing vote before accepting a ballot. |
| 10 | [theory/pgtap](https://github.com/theory/pgtap) | 1,178 | [pgTAP guide](https://github.com/theory/pgtap/blob/main/doc/pgtap.md) | Use planned positive/negative assertions (`lives_ok`, `throws_ok`, `is`, `ok`) with synthetic test identities. |

## Implemented scope

### Tables and invariants

- `community_posts`: UUID ID, auth-profile owner, server-derived campus, `text`/`poll` kind, bounded body, server timestamps, and `pending`/`approved`/`rejected`/`removed` moderation state. Moderation timestamps are consistent with state.
- `community_poll_options`: 2–6 server-created ordered options per poll, each bounded to 80 characters / 320 bytes and unique case-insensitively at creation.
- `community_poll_votes`: one immutable vote per user per poll; composite foreign key ensures the chosen option belongs to the poll; each row carries a unique idempotency key.
- `community_post_reactions`: a single settable `support`, `helpful`, or `celebrate` reaction per user/post. No public reaction totals are exposed.
- `community_ugc_idempotency`: private, actor-scoped replay ledger shared by post, poll, reaction, and vote writes. It stores operation, request digest, resource ID, and creation time—not a second copy of post text.

No write accepts `author_user_id`, campus, or moderation state from the client. Creation derives the author/campus from `auth.uid()` and requires an active account with accepted consent and completed onboarding. Server checks and constraints remain authoritative over client-side validation.

### RPC contract and visibility

The exact call signatures and DTOs are in [`API_CONTRACTS.md`](./API_CONTRACTS.md#day-9--minimum-safe-ugc-data-and-api) and `apps/mobile/src/ugc/types.ts`. Class `LocalSupabaseUgcRepository` in `apps/mobile/src/ugc/localSupabaseRepository.ts` projects untrusted provider data into narrow allow-lists. Public feed reads and writes use RPCs; `getMySubmissions()` uses the existing owner-only RLS `SELECT` policy to show the signed-in author's moderation states. Day 10 wires this boundary into the Home feed; see [`DAY10_FEED.md`](./DAY10_FEED.md).

The public-to-campus feed RPC has **no campus argument**: it derives the viewer's campus, excludes inactive, unconsented, incomplete, or wrong-campus authors, and applies `moderation_state = 'approved'` before a stable newest-first `(created_at, id)` keyset page. Its cursor is opaque, size-limited, and tied to the current campus; page size is 1–50 (default 20). Feed items include post ID/kind/body/time, constant approved state, and ordered poll options. They contain no author/profile IDs, campus identity, moderation internals, vote counts, or reaction counts.

Direct client grants are owner-only: a user can read their own post states and poll options, while other users must use the feed RPC. Reaction/vote rows are visible only to their actor. All direct client table writes are revoked; the idempotency ledger is not granted to client roles. Anonymous reads/writes are denied.

### Idempotency and moderation

- A transaction advisory lock serializes requests with the same authenticated actor + UUID idempotency key. Identical retries return the existing resource; the same key with a different action/payload conflicts.
- Reactions use a stable set/upsert contract plus a unique actor/post constraint, not a toggle that would undo itself on retry. Votes use a unique voter/poll constraint and cannot be changed after submission. Post/poll retries use the shared replay ledger.
- New posts/polls always start `pending`. No automatic or paid moderation is used. A manual `moderate_community_post` RPC is granted only to server `service_role`, with `pending → approved/rejected/removed` and `approved → removed` transitions. It updates state/timestamps only; there is no reviewer-identity audit log or queue yet (deferred safety-operations work). It is a trusted integration hook, not a claim that staff review exists. Do not put a service-role key in the app. With no staffed reviewer, content remains pending and private. A fresh reset contains no seeded UGC, so the public feed starts empty.
- The replay ledger has no expiry yet so long-delayed post retries cannot recreate content. This intentionally trades a small amount of persistent metadata growth for retry safety; design a reviewed cleanup/retention policy before significant scale. No rate limiter, moderation-action audit trail, or staffed operations process exists yet; treat those as launch gates.

Uploads, media/storage, public comments, story replies, and other free-text replies are not present. No storage or paid moderation service is enabled.

## Authorization tests

`supabase/tests/database/day9_ugc_authorization.test.sql` contains 88 pgTAP assertions using synthetic users. It covers anonymous denial; author-private pending/rejected/removed access; other-user denial; direct-write denial; approved-only feed; same-campus feed and cross-campus action denial; service-role-only moderation; content limits; poll option integrity; cursor paging; reaction/vote retry and uniqueness; and author/voter privacy.

## Validation and limitation

- Disposable **PGlite fixture replay** of migrations `001` through `006`, with minimal mocked Supabase `auth` schema/roles, passed. The committed SQL test file was also executed in this fixture with lightweight pgTAP-compatible assertion helpers; all 88 assertions completed. Runtime checks cover pending-by-default post/poll creation, approved-only same-campus feed, retry without duplicate rows, owner-only reads, cross-campus denial, and service-role moderation transitions.
- This is **not** native Supabase/PostgreSQL or the pgTAP extension itself. `supabase db reset` and `supabase test db` could not run because this workspace has no Supabase CLI, PostgreSQL client/server, Docker, or Podman. Run the migration reset and committed pgTAP suite on a full local Supabase stack before release.
- `npm run check` in `apps/mobile`: **pass** — TypeScript, ESLint, and 26 Jest suites / 147 tests. `git diff --check`: **pass**.
- No production moderation staffing, legal review, or real-student pilot readiness is implied.
