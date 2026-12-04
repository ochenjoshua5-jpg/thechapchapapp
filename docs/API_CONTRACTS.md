# ChapChap API and repository contracts

Status: the broad product API remains provisional because the actual ChapChap PRD v3 has not been located. The Day 9 text/poll UGC subset is now implemented in migration `20261129000600_day9_safe_ugc.sql` with a typed client adapter; see the Day 9 contract below. Do not infer unreviewed PRD-dependent fields or features from this slice.

## Day 1 audience and gates decision

See [ADR-001](ADR-001-audience-and-gates.md) for the proposed teen-safe, non-romantic audience policy, reserved gate names, and pending human sign-off. The listed gate names are **not implemented flags**: prohibited real-user features are absent, and non-demo chat uses a disabled adapter. Future server endpoints must enforce default-deny and minor hard-off policy independently of client visibility, with authorization tests. Synthetic person-card swipe prototypes require a server-side false-by-default gate and synthetic-only access before they can exist.

The existing mobile tab shell and shared token module are UI-only and add no API authorization. Typography family names in the token module are design targets, not bundled fonts. A verified badge remains deferred: the current server workflow cannot approve verification, and no client-provided value can establish it.

## Isolated staging plan — proposed only

`ISOLATED_STAGING_PLAN.md` identifies the decisions and approvals required before a dedicated synthetic staging project is provisioned or changed, and the subsequent release-isolation, server authorization and end-to-end work. No remote service or API contract has been activated by this plan.

## Prompt 3 Android readiness review

`PROMPT3_ANDROID_READINESS_HANDOFF.md` records current local tests, blocked-shell JS inspection, current CI status, unrun staged/device checks and official Play-policy references. The owner requested a full real APK but declined a synthetic preview. No APK was built or delivered in this session; no real-user backend, moderation or release gate was enabled. Real-user pilot and production remain NO-GO.

## Prompt 2 announcement DTO foundation — not a live feed

The owner is willing to consider a read-only moderator-published announcements pilot **after** access and safeguarding gates are approved; that is not permission to launch, deploy or provision staging. `apps/mobile/src/announcements/parsePage.ts` is an unwired, proposed client-side parser for a published-only page. It preserves a real empty result, checks bounded shape and projects three fields. It does not fetch data, verify publisher status, enforce access, sanitize server responses before transmission, create a database, implement moderation, or enable a route. The server must authorize and minimize DTOs independently. No new grants or migrations were added. Real-user pilot remains NO-GO. See `PROMPT2_FEED_SAFETY_HANDOFF.md`.

## Prompt 1 isolated blocked-shell foundation

The previously inspected standalone unavailable-only release shell has been removed; it was never selected by the Expo Router entry, EAS profiles or APK workflow. Historical inspection results are in `PROMPT1_RELEASE_FOUNDATION_HANDOFF.md`. No production backend or real sign-in has been implemented.

## Day 3 release readiness audit

No production release artifact or hosted real-user feed was verified. Current source and preview build still include demo repositories/fixtures; explicit demo preview remains labeled and missing configuration fails closed. Local mobile checks and the deliberately disabled verification-handler tests passed, but device QA, current native database tests, staged two-account tests, real moderation/report delivery and complete deletion remain unverified. See `DAY3_RELEASE_READINESS_HANDOFF.md`; real-user rollout remains blocked.

## Day 2 local catalog dependency boundary

The local Supabase catalog adapter imports its existing pagination default and local preference key from fixture-independent `src/backend/catalogConstants.ts` instead of importing the demo repository. Values and stored keys are unchanged; demo mode and local authorization behavior are unchanged. This is **not** a fixture-free release bundle: the shared runtime still imports demo repositories and the feed still imports demo catalog data. No hosted configuration, feed migration, real-user posts or safeguards were enabled. See `DAY2_RELEASE_ISOLATION_HANDOFF.md` for design, test gaps and rollback.

## Day 1 owner decisions and deletion-copy correction

The owner confirmed a single community with no student-selected campus and wants student-authored posts as the eventual first real-user experience. These are **not implemented**: onboarding, feed and discovery still depend on campus in the prototype, and posts are not approved for real users. Do not remove backend scope checks or enable posts before an approved replacement, moderation operations and safeguards exist. See `DAY1_STUDENT_JOURNEY_HANDOFF.md`.

The local deletion screen now acknowledges that posts and safety records exist and that their deletion/retention and backups have not been fully reviewed or tested. This is a copy correction, not an implementation or legal approval of deletion. The Edge Function deletes the authenticated Auth user; success does not establish complete erasure of other data.

## Runtime selection update — explicit synthetic mode only

An explicitly selected `demo` remains an honest synthetic preview (development, or the separately opted-in synthetic preview build). Missing, invalid, unknown or rejected backend configuration now returns unavailable rather than falling back to demo, including development. A valid local Supabase configuration remains local-only; hosted real-user access is still rejected. Demo modules and fixtures remain in the source/bundle; this is not yet a demo-free production artifact. No signup, access or safeguarding gate has been opened. Historical fallback descriptions below and in older handoffs are superseded.

## Current owner direction — ages 17–20 without verification

The owner now requests ages 17–20 and no school or identity verification. The previous 13–19 school-challenge design below is historical and superseded as product direction. This does not enable real signup, establish age eligibility, authorize age-specific features or waive safeguards for 17-year-olds. The demo does not collect or check age. A legally reviewed, privacy-preserving access and safeguarding model remains unresolved; student-selected campus and profile fields are not proof of identity, school affiliation or age. Existing pending-only fields, the 503 endpoint, demo/local-only runtime and disabled real-user chat remain unchanged until a deliberate, tested migration and release review. See `FOUR_HOUR_17_20_ANDROID_PLAYBOOK.md`.

## Historical Day 2 proposed onboarding boundary — superseded; not implemented

The supplied Day 2 specification is a proposed product design pending legal and operational approval; draft `consent_v1.0` has unresolved controller, contact, effective date and hosting disclosures and is not approved legal copy. Real student signup and community access must remain closed until those approvals and server-side safeguards exist. The current demo notice `chapchap-onboarding-notice-v1` is not parental permission or the proposed consent document.

The proposed flow uses email and password, not phone or email OTP. A school-controlled process must establish age band and, for minors, guardian permission **before account information is collected**. A campus selected by a student is only a request; a trusted school verification process alone assigns an approved campus. Unique random campus-bound challenges must be hashed, expire, be single-use and consumed atomically; outcomes are `approved`, `pending` or `rejected`, with no evidence or roster in responses. No email ownership or school membership may be inferred from sign-in. Authenticated access alone must not unlock community features; server authorization must require current consent, applicable guardian permission, approved membership, active account and required safety controls.

Do not collect exact DOB, phone, admission number, guardian contact or raw ID evidence in ChapChap. Email remains private in Auth. Age band, permission references, token hashes and audit data would require restricted server-side storage and approved retention/deletion rules; none is implemented by this Day 2 slice. User-editable metadata is never authoritative. Account withdrawal and deletion must immediately restrict server access, remove ordinary data and handle narrowly justified safety exceptions only after the applicable process is approved and implemented.

**Existing prototype gap:** `profiles.campus_slug` can currently be changed by the owner through allow-listed onboarding/profile RPCs; it is not an approved campus. Existing community RPCs do not enforce the proposed membership and guardian-permission gates. A pending-only verification field and client routing are not sufficient authorization. Do not use this stack with real students or expose it as a live pilot. Main corrected the schema mismatch in the school-challenge migration; a follow-up migration removes client grants and policies without deleting records, and the Edge Function returns 503 for POST. No authoritative membership flow exists. Existing remote installations require separate inspection and reconciliation. Consent receipts and authoritative access enforcement remain outstanding. No live service configuration was changed.

## Day 1 eligibility foundation — inert, not an access gate

Migration `20261201000400_school_eligibility_foundation.sql` adds a private draft table with forced RLS and no client or service-role grants. It permits only pending assessment and unrecorded guardian permission; no functional verification writer, challenge, approval, permission receipt, redemption, or access decision is implemented. Do not populate it with real data. The profile's pending-only verification constraint and the verification endpoint's 503 remain in effect. The endpoint handler has local Deno and loopback HTTP regression tests; these do not test deployed Edge routing, JWT middleware, or database side effects in a full Supabase environment. Crucially, existing prototype community RPCs are **not** wired to this table and must not be exposed for real students: their authoritative access gate remains outstanding. See `DAY1_ELIGIBILITY_FOUNDATION_HANDOFF.md` and `DAY1_VERIFICATION_ENDPOINT_TESTS.md`.

## Safety queue read audit — prototype only

Migration `20261201000500_audit_safety_queue_reads.sql` appends one `report_queue_viewed` event for each successful authorized queue read, with moderator identity, filter and returned count but no copied report evidence or reporter identity. Invalid or unauthorized reads do not become successful-read events. The existing queue remains globally visible to any assigned active moderator and is **not campus-scoped**; the migration does not establish staffed reporting, delivery, escalation or a production audit/retention policy. Native pgTAP tests and a full synthetic integration journey are still required for this slice. See `DAY2_SAFETY_AUDIT_HANDOFF.md`.

## Safety report detail hardening

Migration `20261201000300_report_control_characters.sql` updates `create_safety_report` to reject C0, DEL and C1 controls in the original details before trimming; this includes tabs and line breaks. The demo and local Supabase adapters apply the same rule, and the report form requests a single line. The existing 500-code-point / 2000-byte server limits and report permissions remain in force. This validation does not deliver demo reports or establish staffed moderation. Native pgTAP and deployment of this migration remain release gates; see `SAFETY_REPORT_HARDENING.md`.

## Day 7 release status

See [Day 7 acceptance](DAY7_RELEASE_ACCEPTANCE.md) and [Play listing draft](PLAY_STORE_DRAFT.md). Current checkout is a synthetic preview, not approved for real-student Internal Testing. The incompatible verification path has been disabled rather than enabled; a reviewed implementation and full database testing are still required; real-user chat, media and operational safeguarding remain gated. Web export and component tests do not establish database, Android, legal or store readiness.

## Boundary rule

UI screens depend on typed repositories, not on Supabase tables or client calls directly. The implemented group-discovery boundary is a data-only `BackendRepository`, with `DemoBackendRepository` (deterministic fixture/local persistence) and `LocalSupabaseBackendRepository` (catalogue plus filtered discovery RPC). `AuthRepository` remains separate; `createRuntimeRepositories` selects them from the same `EXPO_PUBLIC_BACKEND_MODE` configuration and shares one client in local Supabase mode. Day 9 adds `LocalSupabaseUgcRepository` as a separate text/poll API adapter; it does not add feed UI or change the Day 8 screen runtime. Other broad product API sketches remain provisional until PRD v3 is reviewed.

Keep the app able to start in either supported mode. A demo-mode account or row is not a real student, not verified, not remotely shared, and not a security substitute for RLS.

## Provisional shared types

These are boundary shapes, not a final database schema. Keep sensitive fields out. Add fields only after the actual PRD/privacy review confirms they are required.

```ts
export type BackendMode = 'demo' | 'local-supabase';

export type CampusSlug = 'bweyogerere' | 'namugongo' | 'lugazi';
export type VerificationState = 'not-submitted' | 'pending' | 'approved' | 'rejected';
export type OnboardingState = 'incomplete' | 'complete';
export type ModerationState = 'pending' | 'approved' | 'rejected' | 'removed';

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface CampusOption {
  slug: CampusSlug;
  displayName: string;
}

export interface SessionProfile {
  userId: string;
  onboardingState: OnboardingState;
  verificationState: VerificationState;
  isDemo: boolean;
}

export interface CommunityCard {
  id: string;
  kind: 'group' | 'community-moment' | 'approved-announcement';
  campus: CampusSlug | null;
  title: string;
  summary: string;
  interestTags: string[];
  localIllustrationKey?: string;
}

export interface CampusFeedItem {
  id: string;
  kind: 'text' | 'poll';
  body: string;
  createdAt: string;
  moderationState: 'approved'; // Only approved same-campus posts reach this DTO.
  options: Array<{ id: string; position: number; text: string }>;
  // No author/profile ID, campus identity, reaction count, or vote count is returned.
}

export type AppErrorCode =
  | 'NOT_AUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'OFFLINE'
  | 'FEATURE_DISABLED'
  | 'UNKNOWN';

export interface AppError {
  code: AppErrorCode;
  userMessage: string;
  retryable: boolean;
  requestId?: string;
}
```

**Privacy invariant:** never add exact date of birth, student/admission ID, phone, guardian contact, schedule/timetable, precise location, verification evidence, or private safety/report details to `SessionProfile`, `CommunityCard`, or a public `CampusFeedItem` DTO. Do not expose a caller-selected `user_id`; derive identity from the authenticated session.

## Repository interfaces

The broad authentication/profile/report/connection interface below remains a future product-contract sketch, not the implemented TypeScript interface. Day 9 UGC methods are not part of that sketch: they are implemented separately as `UgcRepository` in `apps/mobile/src/ugc/types.ts`, with the local adapter and exact SQL contract documented in the Day 9 section below.

```ts
export interface AuthRepository {
  getSessionProfile(): Promise<SessionProfile | null>;
  signInWithEmail(input: { email: string; password: string }): Promise<SessionProfile>;
  signUpWithEmail(input: { email: string; password: string }): Promise<SessionProfile>;
  signOut(): Promise<void>;
}

export interface BackendRepository extends AuthRepository {
  getCampuses(): Promise<CampusOption[]>;
  getMyProfile(): Promise<MyProfile>;
  updateMyProfile(input: AllowedProfileUpdate): Promise<MyProfile>;
  getVerificationState(): Promise<VerificationState>;
  getCommunity(input: {
    campus?: CampusSlug;
    interest?: string;
    cursor?: string | null;
  }): Promise<Page<CommunityCard>>;
  // The separate Day 9 UgcRepository below owns feed/post/poll/reaction/vote calls.
  createReport(input: ReportInput): Promise<{ reportId: string; state: 'received' }>;
  blockUser(input: { targetId: string }): Promise<void>;
  getInAppNotifications(): Promise<InAppNotification[]>;
}
```

`MyProfile`, `AllowedProfileUpdate`, `ReportInput`, and `InAppNotification` are deliberately not fully specified until PRD v3 and privacy decisions are reviewed. Do not invent final fields. For the implemented text/poll API, use the exact Day 9 contracts below rather than adding fields to this older sketch. Day 11 adds a separate, non-romantic `CommunityConnectionsRepository` contract: Mukwanos are accepted community connections, not romantic matches. No dating, swipe, romantic-like, match, Super Nkusiimye, or public/real-user direct-message method exists in this build. Day 13 adds an actor-free `ChatRepository` and notices repository only for local offline fixtures; all real/local-Supabase chat and notification adapters fail closed. See the exact Day 11 and Day 13 contracts below. Real teen chat remains disabled.

## Behavior and error contract

- Lists use stable cursor pagination, explicit loading/empty/error/offline states, and bounded page size.
- `createPost`/`createPoll` return a moderation state; `getCampusFeed` returns approved same-campus items only.
- Retriable UGC writes carry a client-generated UUID idempotency key; the server is authoritative for ownership, reactions, votes, moderation state and campus boundaries.
- Translate infrastructure errors to stable `AppErrorCode` values and plain user messages. Never return raw SQL, auth error strings, service keys or private report data to screens/logs.
- Disabled product features return `FEATURE_DISABLED` from the backend as well as being hidden/disabled in UI. UI visibility is not authorization.
- A block must be enforced in discovery/feed/connection/chat queries at the backend, not only by hiding a card.
- Report creation is private to the reporter and authorized safety staff. The reported user must not learn the reporter's identity through the client contract.
- The offline repository should follow the safe DTO shape, use non-sensitive local fixtures, and persist only device-local test state. UI copy must not imply school verification or real-user moderation.

## Provisional database domains — do not migrate on Day 1

After PRD review, the likely minimal domains are campuses, profiles, consent records, interests/groups, moderated posts/polls/reactions, reports/blocks and in-app notifications. Day 11 implements only explicit, non-romantic campus community connections; messages remain gated. Do not create an expansive schema from the screenshots or the separate 84-hour Drive plan. Every exposed Supabase table must have deliberate grants, RLS and positive/negative tests before a screen uses it.

## Local-vs-hosted behavior

- `demo` mode must work with no cloud account or network after package setup.
- `local-supabase` points only to a developer-controlled local stack. Android hardware uses the machine's private LAN IP, not `localhost`; never expose development services publicly.
- A hosted Supabase free plan is optional and must not be assumed permanent or required. Stop if setup asks for a card, paid trial, SMS provider or upgrade.
- No real student signup, ID-upload verification or production messaging is enabled by this Day 1 contract.

## Day 4 auth/session implementation note

The Day 1 `SessionProfile` shape above remains provisional; PRD-dependent onboarding and verification values are not populated by the Day 4 app. At the Day 4 checkpoint, the implemented client session DTO was intentionally narrower (`userId` and `isDemo` only), and the only private profile database column was `user_id`. Day 5 and Day 6 later added allow-listed owner-only onboarding/profile fields as documented below. Authenticated profile APIs still accept no caller-selected user ID. The development fixture is an explicit `signInWithDemo` action, not a fake email/password account; email/password auth is handled only by the local Supabase adapter. Do not treat the local fixture as a server-authenticated student.

## Day 3 runtime implementation note

`apps/mobile/src/backend/types.ts` implements a compact `BackendRepository` for campus options, interests, groups, fictional member examples, and the local campus-filter preference. `DemoBackendRepository` reads deterministic in-app fixtures and uses the existing local key-value storage abstraction; it performs no network calls. `LocalSupabaseBackendRepository` reads the synthetic catalog tables, shares the same Supabase client as local Auth, and stores the campus filter locally rather than on a user profile. `EXPO_PUBLIC_BACKEND_MODE=demo` explicitly selects the offline fixture; missing or invalid local settings now fail closed instead of falling back. The backend mode banner distinguishes the fixture from local database mode. `docs/DAY3_BACKEND.md` describes historical setup; its fallback statements are superseded by the runtime selection update above.

## Day 6 private profile/settings implementation note

`apps/mobile/src/profile/types.ts` defines the owner DTO and runtime allow-list for display name, catalogue campus, pronouns, short bio, catalogue interests, restricted/campus visibility, profile-card display choices, and two optional in-app preferences. `get_my_profile()` and `update_my_profile(jsonb)` take no user ID and derive ownership from `auth.uid()`; direct profile writes remain revoked. Defaults are `restricted`, hidden campus/interests, and optional in-app preferences off. Preferences do not enable push delivery. Owner-only milestones are derived locally from the private DTO and are not exposed by the public-profile projection.

For local Supabase account deletion, the mobile repository invokes `delete-my-account` without an ID. The trusted Edge Function validates the bearer token and calls the Auth Admin API with a server-only service-role key. The deletion scope, local-demo deletion behavior, outstanding JWT caveat, and unapproved safety-evidence proposal are documented in `docs/DAY6_PROFILE_SETTINGS.md`; do not claim broader deletion or an approved exception.

## Day 7 — safe community discovery

`BackendRepository.discoverCommunity(campus, interest, cursor, pageSize?)` returns a keyset-paginated `Page<CommunityDiscoveryItem>`. `campus` and `interest` are a known slug or `null` (all campuses/interests); `cursor` is opaque and must be passed back unchanged with the same filters. `pageSize` defaults to 20 and is bounded to 1–50.

```ts
export interface CommunityDiscoveryItem {
  id: string;
  kind: 'group';
  campusSlug: CampusSlug;
  title: string;
  summary: string;
  interestSlugs: InterestSlug[];
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
```

The DTO is deliberately group-only. It does not contain a user/profile/author ID, member roster/count, display name, exact DOB, phone/email/private contact, school/admission ID, the profile owner's campus, precise location, moderation metadata, popularity/attractiveness score, compatibility score, or a romantic action. Provider JSON is runtime-projected into this allow-list; unknown server keys are discarded. The offline repository returns the same shape.

### Day 3 scope and release limitations

The synthetic UI suppresses duplicate IDs both on the first page and on subsequent pages, ignores stale requests, prevents concurrent requests for the same page and retries a failed page with its original cursor. A component regression test covers repeated load-more taps while the next page is unresolved; it is not an Android device test. This is defensive presentation behavior, not server authorization or a guarantee of snapshot-consistent pages when data changes between requests.

The implemented DTO deliberately omits membership counts, remote preview media and moderation metadata. Artwork is bundled and has an error fallback; there are no signed media reads in this slice. Results are approved groups only; campus and interest are filters and the existing sort is alphabetical with an ID tie-break, **not** a campus-diversity/shared-interest ranking. No person recommendations are made. Do not infer a student’s age from the absence of person recommendations.

Real-user eligibility and permission controls described in the Day 2 boundary remain unimplemented. The existing database has no suspended-campus model or general automatic report-exclusion policy. Owner suspension, group moderation status, visibility and bidirectional user blocks are filtered by the existing RPC, but these gaps prevent real-user deployment. A report alone is not a moderation decision. Adding these policies requires a reviewed model and database allow/deny tests; client filtering cannot substitute.

### Discovery policy and ordering

- Local Supabase calls `public.discover_community(p_campus, p_interest, p_cursor, p_page_size)`; the RPC requires an authenticated, active profile. Anonymous RPC/table reads are denied. The mobile client never reads `interest_groups`, `group_memberships`, `user_blocks`, or a public profile scan directly.
- Campus is a group/catalogue filter, not a user-location field. A caller may choose a campus, but the response contains only group cards for that filter and never a member's profile-campus value. Current `profiles` RLS continues to expose only the caller's own profile row.
- Candidate groups must be approved. A user-created group is included only when its owner is active, has campus-level profile visibility, and the group's campus matches the owner's campus. Groups owned by a suspended/restricted profile are omitted. A block in either direction omits groups from the other account. All of these checks run in the candidate `WHERE` clause before ordering and pagination.
- `group_memberships` is private and owner-readable only; no member roster or count is returned. `user_blocks` is private to the blocker. Direct client writes to group memberships are not granted; block insert/delete is self-scoped by RLS.
- There is no ranking score or engagement/popularity signal. Eligible cards sort by `lower(trim(title))` under the stable `C` collation, then by `id` as a tie-break. Keyset cursors include the selected filters and last sort key/id; changing filters, a malformed cursor, or an invalid page size returns a stable validation error.
- Discovery is campus/community/group/interest exploration only. There is no person-swiping result, romantic compatibility field, like/super-like/match endpoint, or chat action in this contract.

### Day 7 error mapping

| Code | Meaning | Retry? |
|---|---|---:|
| `NOT_AUTHENTICATED` | The RPC was called without a signed-in user (`42501`). | No; sign in. |
| `FORBIDDEN` | The authenticated profile is suspended/inactive (`42501`). | No; contact the app's authorized support path. |
| `INVALID_SELECTION` | Unknown campus/interest or page size outside 1–50 (`22023`). | No; refresh valid options. |
| `INVALID_CURSOR` | Malformed cursor or cursor does not match the current campus/interest filters (`22023`). | Yes; restart from the first page. |
| `INVALID_DATA` | Response is not the documented safe DTO/page shape. | No; record a sanitized diagnostic and fix the backend. |
| `BACKEND_UNAVAILABLE` | Network or generic backend failure, without provider detail. | Yes. |

The original PRD v3 itself is still not present in the accessible workspace; implementation follows the reviewed Day 7 requirements in the build playbooks and the teen-safe boundary. See `docs/DAY7_DISCOVERY.md` for reviewed image notes, repository research, the exact schema/RLS choices, and validation limitations.

## Day 4 feed safety and scope

The agreed prototype content scope is text and polls; photos remain unavailable until private Storage, signed reads, moderation and their authorization tests are implemented. Video, music, disappearing media, stories and story replies are not enabled. The existing feed UI fails closed on a page containing unapproved content and deduplicates IDs on initial, refreshed and subsequent pages. A non-advancing cursor stops pagination and offers a fresh first-page reload; a failed page does not discard earlier cards. This defensive client behavior is not a substitute for server visibility authorization or snapshot-consistent pagination.

**Real-user release gate:** the current UGC RPCs rely on prototype onboarding consent and a user-selectable campus, not authoritative school approval, guardian permission or the required staffed safeguarding model. Do not deploy or enable freeform student content until those controls and server-side authorization are implemented and tested. Owner post edit/delete, private media, and Storage policies are not implemented by this slice. See `DAY2_ONBOARDING_HANDOFF.md` and `DAY4_FEED_HANDOFF.md`.

## Day 9 — minimum safe UGC data and API

Migration `supabase/migrations/20261129000600_day9_safe_ugc.sql` implements a text/poll-only UGC slice. The typed client adapter is class `LocalSupabaseUgcRepository` in `apps/mobile/src/ugc/localSupabaseRepository.ts`; it is wired to the Home feed through `apps/mobile/src/backend/runtime.ts`. Public feed reads and all writes use the following narrow RPCs. The author's private status list uses a bounded direct `SELECT` under the existing owner-only RLS policy:

| Repository method | RPC | Contract |
|---|---|---|
| `getCampusFeed(cursor?, pageSize?)` | `get_campus_feed(p_cursor, p_page_size)` | Authenticated, fully onboarded active account only. Campus comes only from `auth.uid()`'s profile. Returns approved posts by currently active, consented, fully onboarded authors from that campus, ordered newest-first by `(created_at, id)` keyset; default 20, max 50. |
| `getMySubmissions()` | Owner-scoped `SELECT` on `community_posts` | Returns the latest 20 rows allowed by the author's RLS policy with only ID, kind, body, timestamp, and moderation state. It cannot read other authors' states and is never used for the public feed. |
| `createPost({ body, idempotencyKey })` | `create_community_post(p_body, p_idempotency_key)` | Creates one text post in the caller's own profile campus, returns `{ postId, moderationState, createdAt, idempotent }`. New rows default to `pending`. |
| `createPoll({ prompt, options, idempotencyKey })` | `create_community_poll(p_prompt, p_options, p_idempotency_key)` | Creates a pending poll and 2–6 ordered options atomically; returns the same post result. |
| `reactToPost({ postId, reactionType, idempotencyKey })` | `react_to_community_post(p_post_id, p_reaction_type, p_idempotency_key)` | Sets one `support`, `helpful`, or `celebrate` reaction per actor/post, only on an approved same-campus post. It is a set operation, not a toggle. |
| `voteInPoll({ postId, optionId, idempotencyKey })` | `vote_in_community_poll(p_post_id, p_option_id, p_idempotency_key)` | One immutable vote per user/poll, only on an approved same-campus poll and an option belonging to that poll. |

The `get_campus_feed` cursor is opaque, capped at 2048 characters, and bound to the authenticated profile's current campus. Changing campus invalidates a cursor. Input limits are enforced again in Postgres: post body 1–1000 characters / 4000 bytes; poll prompt 1–500 characters / 2000 bytes; 2–6 unique case-insensitive options, each 1–80 characters / 320 bytes; reaction type allow-list; cursor page size 1–50. No client write accepts an author ID, campus, or moderation state.

| SQLSTATE | Client error | Meaning |
|---|---|---|
| `42501` | `NOT_AUTHENTICATED` / `FORBIDDEN` | No session, incomplete/inactive account, or content/action outside the caller's campus. |
| `22023` | `INVALID_INPUT` / `INVALID_CURSOR` | Bounds, allow-list, or cursor validation failed. |
| `23505` | `CONFLICT` | Idempotency key reused with a different request or an immutable poll vote already exists. |
| `P0002` | `NOT_FOUND` | A previous idempotent write's resource is no longer available. |
| Other | `BACKEND_UNAVAILABLE` | Provider details are hidden from the UI; generic failures are retryable. |

### Visibility, ownership, and moderation

- Anonymous access is denied. Base-table grants are limited to authenticated `SELECT` for owner-private views: authors can read their own pending/approved/rejected/removed post rows and poll options; actors/voters can read only their own reaction/vote rows. Direct client inserts, updates, and deletes are revoked, and the idempotency ledger has no client grant or policy.
- Other users cannot scan the post/options base tables. `get_campus_feed` is the public-to-this-campus read path and only emits approved same-campus rows. The DTO includes `id`, `kind`, `body`, `createdAt`, constant `moderationState: 'approved'`, and ordered poll options; it omits author/profile IDs, campus identity, vote totals, reaction totals, and moderation details.
- A post/poll's author and campus are derived server-side from `auth.uid()` and an active profile with accepted consent and completed onboarding. Reactions/votes require the target and author to be currently eligible and same-campus; cross-campus IDs are treated as unavailable.
- All user-created content starts `pending`; nothing auto-approves. `moderate_community_post` is executable only by the server-only `service_role` and allows `pending → approved/rejected/removed` and `approved → removed`. It is an integration hook, not a staffed queue or review operation; it currently records state/timestamps but no moderator identity/audit history. No service-role key, moderator UI, review SLA, rate limiter, or paid moderation service is added. If no staffed reviewer is available, submitted UGC stays private in pending state and the fresh-reset feed has no seeded posts.
- The replay ledger is scoped to `(actor_user_id, idempotency_key)` and shared across write types. A transaction advisory lock serializes retries; identical retries return the existing resource, while reuse with a different operation/payload conflicts. Reaction rows are unique per actor/post and poll votes per voter/poll in addition to the ledger. Ledger rows have no expiry so a delayed create retry cannot duplicate a post; cleanup/retention policy is a follow-up before large-scale use.

The SQL allow/deny suite is `supabase/tests/database/day9_ugc_authorization.test.sql`. Native `supabase db reset` / `supabase test db` could not be run in this environment because Supabase CLI, PostgreSQL, Docker, and Podman are absent. A disposable PGlite fixture replayed migrations 001–006 with minimal mocked `auth` schema/roles. The committed SQL test file executed all 88 assertions using lightweight pgTAP-compatible helpers, plus runtime checks for pending-by-default writes, approved-only feed, duplicate-free retries, owner/private access, same-campus filtering, and service-role moderation. This is not native Supabase/Postgres or the pgTAP extension; run both reset and the committed test on a full local stack before release. See `docs/DAY9_UGC.md` for source review and the exact validation boundary.

Uploads/media, storage buckets, public comments, replies, story replies, reactions or votes counts, and external moderation services are not part of this contract.

## Day 11 — explicit community connections

Migration `supabase/migrations/20261129000700_day11_community_connections.sql` and `apps/mobile/src/connections/types.ts` define a non-romantic `CommunityConnectionsRepository`. A Mukwano in this build is **an accepted community connection**, not a romantic match. The UI route is `apps/mobile/app/(tabs)/mukwanos.tsx` and renders the list/empty, incoming request, sent request, and candidate states in `MukwanosScreen`.

| Repository method | RPC | Contract |
|---|---|---|
| `getConnections()` | `get_my_community_connections()` | Derives the viewer from `auth.uid()`. Returns four arrays: `accepted`, `incoming`, `outgoing`, and eligible campus `candidates` (the candidate array is capped at 50). Each peer projection is limited to UUID, display name, request ID where applicable, and timestamp; no bio, contact details, age, campus, presence, message, or popularity data is returned. |
| `requestConnection({ targetUserId, idempotencyKey })` | `request_community_connection(p_target_user_id, p_idempotency_key)` | Creates one `pending` request. Self, ineligible, cross-campus, or blocked targets are denied. Repeated same-direction requests return the existing state without another row; one pair can have only one row in either direction. |
| `acceptRequest({ requestId, idempotencyKey })` | `accept_community_connection(p_request_id, p_idempotency_key)` | Only the addressed recipient can accept. Eligibility, same campus, and both block directions are rechecked at acceptance. The result becomes `accepted` and appears in both participants' Mukwanos lists. |
| `rejectRequest({ requestId, idempotencyKey })` | `reject_community_connection(p_request_id, p_idempotency_key)` | Only the addressed recipient can decline. A declined request is not a connection; it remains closed to re-request in this build. |

For this slice, both parties must have an active profile, completed onboarding, accepted the existing current consent version, a display name, `profile_visibility = 'campus'`, and the same non-null campus. This deliberately uses existing server fields only; it does not infer an age threshold, school verification rule, PRD glossary item, or permission to chat. Blocks in either direction remove the pair from list/candidate output and deny request/accept operations. The block insert trigger locks the same profile pair used by request/accept, preventing a concurrent block insert from slipping past the check. Connection/request/idempotency tables are RLS-forced and have no client table grants; all allowed reads/writes go through the four authenticated RPCs. A reciprocal request never auto-accepts.

The teen romantic feature flags `dating_swipe`, `dating_like`, `dating_match`, and `super_nkusiimye` are stored privately and constrained to `false`. An internal server guard fails closed for every `teen*` mode; it is not client-executable. **No public romantic action RPC or mobile repository method exists** in this build. The daily two-per-day Super Nkusiimye limit is not implemented; it is only a possible future adult-only rule, pending separate legal/privacy and app-store review.

The focused suite is `supabase/tests/database/day11_community_connections_authorization.test.sql`. See `docs/DAY11_CONNECTIONS.md` for the eligibility decision, reference screenshot/source review, anti-repeat behavior, and validation boundary.

## Day 5 chat decision

The product owner requested eventual real-user one-to-one chat for accepted connections, now targets ages 17–20 with no verification, and previously chose to separate minors from adults in future one-to-one chat until safeguarding review decides otherwise. Trusted age eligibility and this separation are not implemented. This is a product direction, **not** school, legal or safeguarding approval of a staffed safety model. Real-user chat remains OFF; stranger messaging is never permitted. `real_user_chat_enabled` is a reserved default-off server gate name, **not an implemented feature flag**. Non-demo runtime uses the disabled adapter; no server messaging or private Realtime implementation exists. Before any real-user activation, implement and test current membership, accepted-connection and bidirectional block authorization for every operation and subscription, immediate revocation, rate limits, idempotency and a reviewed staffed safeguarding model. Client checks cannot provide these guarantees.

The synthetic repository's block/re-read/send/mark-read and console-output tests exercise only local fixtures. They do not establish real-time revocation, non-member database denial, private channel policies, or a general absence of sensitive logging in future infrastructure.

## Day 6 safety operations boundary

The product owner supplied Ochen Joshua and `ochenjoshua5@gmail.com` as the designated safety contact. The app displays the supplied contact without claiming independent verification or response coverage. Synthetic reports remain on-device and are not delivered to that contact. Staffing, legal review of evidence handling, and school safeguarding operations remain release prerequisites. Proposed five-minute alerts, review targets, appeals, retention automation and queue-read audit coverage are not implemented or tested; see [Day 6 handoff](DAY6_SAFETY_HANDOFF.md). The existing server report categories are the seven listed there. This documentation and UI do not create an operational moderation service.

## Day 13 — local synthetic chat and in-app notices

The Day 13 adapters are intentionally separate from the earlier Supabase API sketches. There is no Day 13 SQL table, RPC, or Realtime channel. The environment had no local Supabase/Postgres/container runtime; `createRuntimeRepositories` selects the device-local fixture adapters only for `mode = 'demo'`. Local-Supabase and unavailable modes select fail-closed chat and notification adapters. A local Supabase URL alone never enables messaging.

```ts
export type ChatMessage = {
  id: string;
  conversationId: string;
  senderUserId: string;
  body: string;
  createdAt: string;
};

export interface ChatRepository {
  listConversations(): Promise<ChatConversationSummary[]>;
  getConversation(conversationId: string): Promise<ChatThread>;
  markRead(conversationId: string): Promise<void>;
  sendMessage(input: {
    conversationId: string;
    body: string;
    idempotencyKey: string;
  }): Promise<ChatSendResult>;
}

export type SafeNotification = {
  id: string;
  kind: 'community' | 'inbox' | 'safety' | 'milestone';
  title: string;
  body: string;
  createdAt: string;
  isRead: boolean;
};
```

### Demo authorization and retry rules

- Every `DemoChatRepository` call checks the exact synthetic demo session marker. The actor is derived from that fixed development fixture; no method accepts a sender ID.
- A chat fixture is accessible only if the peer is an accepted current Mukwano, the actor and peer are fixture members, and neither peer is in the demo block set. List, thread, mark-read, and send all repeat the checks. Unknown conversation IDs are denied. The demo list starts empty until the seeded incoming Ari request is accepted.
- Message bodies are trimmed text, 1–500 Unicode code points; the UI renders them as text, not interpreted markup. Media and control characters are rejected. Writes are serialized per storage object and use a persisted idempotency ledger. A repeated same-key/same-body call returns the one prior message; a same-key/different-body or different-thread replay is a conflict. Retry after uncertain local-storage acknowledgement does not append a duplicate.
- The UI requires `AuthMode === 'demo'`, `session.isDemo === true`, and `repository.mode === 'demo'` before it calls the chat boundary. It contains no arbitrary recipient/search path; the search filters only already-authorized accepted conversations.
- `ChatFailure` codes are `DISABLED`, `NOT_AUTHENTICATED`, `INVALID_INPUT`, `FORBIDDEN`, `CONFLICT`, `INVALID_DATA`, and `UNAVAILABLE`. The disabled adapter rejects list, thread, mark-read, and send.

### Notification privacy and delivery

- The demo notification feed consists of generic local fixtures. Its persisted view state contains only a version and IDs from the fixed fixture allow-list. No notification body/payload can contain a sender ID, message ID/text, report ID/evidence, or target ID.
- The typed repository exposes only `listNotifications`, `markRead(fixtureId)`, and `markAllRead`. The unread count is derived from the safe DTO and appears in the signed-in owner's My Space only; milestone badges remain profile-content-derived and owner-only, with no score/rank/leaderboard.
- Existing settings switches remain optional private in-app preferences. They do not connect push, SMS, email, background delivery, or an external service. Real/local-Supabase and unavailable modes use `DisabledNotificationsRepository`.
- `NotificationFailure` codes are `DISABLED`, `NOT_AUTHENTICATED`, `INVALID_INPUT`, `INVALID_DATA`, and `UNAVAILABLE`; provider/storage details are not included in UI copy.

A future Supabase-backed chat cannot use this local contract as authorization. Before enabling it, server-side policies must recheck the seeded-account allow-list, current `auth.uid()`, accepted relationship, current channel membership, and both block directions for every read/write. Supabase Realtime must use a private channel (`private: true`, public access disabled) with tested authorization policies; do not attempt to enable RLS on the managed `realtime.messages` table through an app migration. See `docs/DAY13_CHAT_NOTIFICATIONS.md` for UI states, operational limitations, and validation evidence.

## Pass 1 production isolation and notices — implementation note

Status: partial Pass 1. Items below are implemented and locally verified. Items under "Deferred" are not implemented.

### Implemented

- **Production bundle isolation.** `apps/mobile/metro.config.js` resolves `@/src/backend/demoRuntime` to an empty module when `EXPO_PUBLIC_BACKEND_MODE=supabase`. The demo repositories, fixture data, and demo-only copy therefore never enter a supabase export. `src/backend/runtime.ts` loads the demo runtime lazily and only when `BUILD_PERMITS_DEMO` (mode not `supabase`) holds. Demo and unset builds keep demo mode.
- **Shared catalogue.** `src/backend/catalog.ts` holds the real campus and interest options (`CAMPUS_OPTIONS`, `INTEREST_OPTIONS`). It replaces the demo-named constants in production screens. No RPC or DTO changed.
- **Production copy.** Synthetic and prototype wording was removed from production-reachable screens and the web manifest. Demo-only copy is gated inline on the build mode so the minifier drops it from supabase builds.
- **Chat own-message alignment.** `ChatConversationView` takes `currentUserId` from the auth session, not a demo UUID.
- **Notifications badge.** `my-space.tsx` reads unread counts from `LocalSupabaseNotificationsRepository` for real signed-in accounts (`list_my_notifications` RPC, owner-only RLS). `ProfileOverviewScreen` takes a `noticesEnabled` prop.
- **Scanner.** `scripts/scan-production-bundle.cjs` now also rejects demo repository class names, `DEMO_*` identifiers, `demoRuntime`, fixture UUIDs, `synthetic`, `fixture`, and the demo copy phrases listed in the script.

### Corrected statement

The Day 13 note above says real and local-Supabase notifications use `DisabledNotificationsRepository`. That is no longer true. Supabase mode uses `LocalSupabaseNotificationsRepository` for the in-app notice list and unread count. The existing `community_notifications` table and RPCs (`list_my_notifications`, `mark_notification_read`, `mark_all_notifications_read`) are the only server surface for it.

### Deferred (not implemented in this pass)

- **Campus model for users with `campus_slug IS NULL`.** The `20261202000100` migration permits null campus, but the campus helpers (`ugc_private_actor_campus`, `private.connection_eligible_campus`, `private.safety_actor_campus`) and about 65 campus joins still fail closed without a campus. The existing test `optional_campus_onboarding.test.sql` asserts that behaviour. Changing it needs a product decision on the single shared scope. It is not changed here.
- **Post replies** (`community_post_replies`, keyset list RPC, create RPC, `post_reply` trigger), **Daily Question replies**, and **photo uploads** (`post-media` bucket, `storage.objects` RLS). None is implemented, and no migration for them exists.
- **`safety_update` trigger.** The `community_notifications.kind` check already allows it. No trigger writes it yet.

### Verification

- Local PostgreSQL 16 with a Supabase auth stub, pgTAP 1.3.3 built from its upstream source. All 16 migrations apply in order. The 15 existing pgTAP files pass 282/282 on a clean reset.
- No Docker or `supabase` CLI runtime was available. `supabase db reset` and `supabase test db` were not run here.

## Pass 2 — private chat, replies, photos, moderation, and account deletion

Status: implemented on branch `arena/ed578fab-thechapchapapp` and verified locally. Remote Supabase migrations and any Vercel or Netlify deployment have **not** been applied or triggered; they need explicit confirmation first.

Shared rules for every RPC below:
- Callers must be signed in (`auth.uid()`), with `account_status = 'active'`. Anonymous calls get SQLSTATE `42501`.
- Blocks apply in both directions. A block or suspension revokes access on the next call, with no cached allow.
- Clients never read or write the base tables directly. Row-level security limits direct reads to the same predicates the RPCs use.
- Keyset pagination only. Cursors are `(created_at, id)` pairs. There are no offset pages.
- Idempotent writes take a caller-generated UUID key. The server stores a SHA-256 request digest. Replaying the same key returns the stored result with `idempotent: true`. Reusing a key for different content returns `23505`.
- Free text is plain text: control characters are rejected and nothing is rendered as HTML or Markdown.

### Private chat (accepted connections only)

Access requires an `accepted` row in `community_connection_requests` between the two users, both accounts active, and no block in either direction. The rule lives in `private.chat_access_allowed(user, conversation)`.

| RPC | Arguments | Returns | Notes |
| --- | --- | --- | --- |
| `chat_open_conversation` | `p_peer_user_id uuid` | conversation id | Opens or reuses the 1:1 thread. Denied unless the connection is accepted. |
| `chat_list_conversations` | none | conversations with unread status | Only conversations the caller can still access. |
| `chat_get_messages` | `p_conversation_id, p_before_created_at, p_before_id, p_limit` | oldest-first page + cursor | `p_limit` is clamped to 1–50. |
| `chat_send_message` | `p_conversation_id, p_body, p_idempotency_key` | message + `idempotent` | 1–500 plain-text characters. Rate limit: 20 messages per sender per minute, `53400`. |
| `chat_mark_read` | `p_conversation_id` | void | Members only. |

Realtime: `realtime.messages` has RLS limited to conversation participants who still pass `chat_access_allowed`. The client subscribes to a private channel per conversation and falls back to polling when the channel drops. Blocking or suspension removes the subscription's authority on the server side, so the client must treat a `FORBIDDEN` response as final and close the thread.

Client: `LocalSupabaseChatRepository` (`apps/mobile/src/chat/localSupabaseRepository.ts`). `ChatScreen` and `ChatConversationView` use it for `supabase` and `local-supabase`. Failed sends keep the draft and retry with the same key.

### Post replies

Table `community_post_replies` (RLS on, no direct client grants).

| RPC | Arguments | Returns | Notes |
| --- | --- | --- | --- |
| `create_post_reply` | `p_post_id, p_body, p_idempotency_key` | `{ replyId, createdAt, idempotent }` | Post must be approved and visible to the caller on the same campus. Body 1–500 characters. Rate limit: 20 replies per hour (`P0001`). Blocks apply both ways. |
| `list_post_replies` | `p_post_id, p_before_created_at, p_before_id, p_limit` | `{ replies, hasMore, nextCursor }` | Oldest first within a page. Replies from blocked users are hidden from the blocker and from the blocked user. Replies carry the neutral label `Community member`, never a display name or campus. |
| `delete_my_post_reply` | `p_reply_id` | void | Author only. Otherwise `P0002`. |

Trigger `private.guard_reply_author_active` rejects inserts from non-active authors. Trigger `private.notify_post_reply` writes a `post_reply` notice to the post author, except when the author replies to their own post or a block applies.

Daily Question: `publish_daily_question(p_campus_slug, p_question, p_question_date)` is moderator-only, one per campus per day in `Africa/Kampala`. It creates an ordinary approved post authored by the moderator account. `get_daily_question()` returns today's question for the caller's campus. Replies on the Daily Question use the normal reply path.

### Photo posts

- Bucket `post-media`: private, 5 MB limit, MIME allow-list `image/jpeg`, `image/png`, `image/webp`.
- `storage.objects` policies: insert, update, and delete only inside the caller's own folder, `{auth.uid()}/…`. Read is granted only through `private.can_read_post_media_object`, which allows the owner and viewers who can see the approved post.
- `create_community_photo_post(p_body, p_storage_path, p_idempotency_key)`: body 1–1000 characters. The path must match the caller's folder. The object's stored MIME type and size are checked from storage metadata, not from client values. Each object attaches to one post. Rate limit: 10 uploads per hour.
- `get_post_media_path(p_post_id)`: returns the path only for a visible post. The client then requests a signed URL with a short TTL (300 seconds). Storage paths are never included in the feed.
- `get_campus_feed` adds a boolean `hasMedia` only.
- Client: `LocalSupabaseUgcRepository.uploadPostPhoto`, `createPhotoPost`, `getPostMediaUrl`. The composer keeps the photo in memory and never writes it to the saved draft. Upload failures and load failures show a retry control.

### Reply reports and moderation

- `create_safety_report` accepts target type `reply`. Visibility is checked against the reply's post and author.
- `inspect_safety_report_content(p_report_id)` returns the content for `post`, `reply`, and `profile` targets. Each call writes an audit row.
- `review_safety_report(p_report_id, p_decision, p_moderator_note)`: decisions `dismiss`, `remove_content`, `suspend_account`. The reporter gets a `safety_update` notice that does not name the subject, the content, or the moderator.
- `list_safety_reports(p_status, p_target_type, p_after_created_at, p_after_report_id, p_page_size)` returns `{ reports, hasMore, nextCursor }`, with page size clamped 1–50. The former 50-report cap is gone; the client pages with "Load more reports". The client fails closed when `hasMore` is absent.

### Account deletion (`supabase/functions/delete-my-account`)

Order of operations in `index.ts`:
1. Validate the bearer token through Auth. Reject missing or malformed requests (`guards.ts`, `validateDeleteRequest`).
2. Remove the caller's `post-media` objects, walking `{userId}/` recursively (`storage.ts`, `removeUserPostMedia`). Storage failures stop the flow before the account is deleted, so a retry can finish.
3. Delete the Auth user. Foreign keys from `profiles` cascade to posts, replies, reactions, poll votes, photo records, chat conversation members, chat messages, connection requests, blocks, notices, and idempotency rows. `profiles` itself cascades from `auth.users`.

Retained on purpose, and disclosed in `public/delete-account.html` and `public/privacy.html`:
- `safety_reports` has no profile foreign key, so moderation evidence survives deletion with its subject ID detached from any profile.
- Safety audit records are append-only and are retained.
- Database backups expire on the hosting provider's schedule. No retention period has been approved.

Tests: `deno test supabase/functions/delete-my-account/` (14 tests: guards and storage cleanup, using local assertion helpers because `jsr:` imports cannot load in this sandbox).

### Verification

- pgTAP (`supabase/tests/database/`): `private_chat_authorization` 32/32, `replies_media_authorization` 59/59, `moderation_pagination_authorization` plan 27, and the earlier suites. Full run reports `TOTAL FAILURES: 0`. Run on a local PostgreSQL 16 harness, because Docker is not available here.
- Jest: `npm test` across the app (see `LAUNCH_SETUP.md` for the current counts).
