# ChapChap API and repository contracts — Day 1 draft

Status: **interface draft only**. The actual ChapChap PRD v3 has not been located, so confirm profile fields, consent, verification, post types, relationships and campus rules before freezing schema or generating Supabase migrations.

## Boundary rule

UI screens depend on typed repositories, not on Supabase tables or client calls directly. The implemented data boundary is a data-only `BackendRepository`, with `DemoBackendRepository` (deterministic fixture/local persistence) and `LocalSupabaseBackendRepository` (local read-only catalogue). `AuthRepository` remains separate; `createRuntimeRepositories` selects both from the same `EXPO_PUBLIC_BACKEND_MODE` configuration and shares one client in local Supabase mode. The broad product API sketched below remains provisional until PRD v3.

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

export interface FeedItem {
  id: string;
  kind: 'text-post' | 'poll' | 'announcement';
  author: { id: string; displayName: string; campus: CampusSlug | null };
  body: string;
  createdAt: string;
  moderationState: 'approved'; // Public feed DTOs must not include pending rows.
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

**Privacy invariant:** never add exact date of birth, student/admission ID, phone, guardian contact, schedule/timetable, precise location, verification evidence, or private safety/report details to `SessionProfile`, `CommunityCard`, or a public `FeedItem` DTO. Do not expose `user_id` chosen by a client; derive identity from the authenticated session.

## Repository interfaces

The following is a future product-contract sketch, not the currently implemented TypeScript interface. PRD-dependent methods and DTOs remain deferred. The concrete Day 3 catalogue interface and its exact methods are documented below in the implementation note.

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
  getFeed(input: {
    campus?: CampusSlug;
    cursor?: string | null;
  }): Promise<Page<FeedItem>>;
  createPost(input: CreatePostInput): Promise<{ id: string; state: 'pending' | 'approved' }>;
  reactToPost(input: { postId: string; reaction: string; idempotencyKey: string }): Promise<void>;
  voteInPoll(input: { pollId: string; optionId: string; idempotencyKey: string }): Promise<void>;
  createReport(input: ReportInput): Promise<{ reportId: string; state: 'received' }>;
  blockUser(input: { targetId: string }): Promise<void>;
  getInAppNotifications(): Promise<InAppNotification[]>;
}
```

`MyProfile`, `AllowedProfileUpdate`, `CreatePostInput`, `ReportInput`, and `InAppNotification` are deliberately not fully specified until PRD v3 and privacy decisions are reviewed. Do not invent final fields. The PRD's daily Super Nkusiimye action and teen romantic matches have no repository method. `requestConnection`/`acceptConnection` and chat methods are optional, feature-gated contracts only; real teen chat remains disabled in the current scope.

## Behavior and error contract

- Lists use stable cursor pagination, explicit loading/empty/error/offline states, and bounded page size.
- `createPost` returns a moderation state; public `getFeed` returns approved items only.
- Retriable writes carry a client-generated idempotency key; the server is authoritative for reactions, votes, membership, verification, moderation and action limits.
- Translate infrastructure errors to stable `AppErrorCode` values and plain user messages. Never return raw SQL, auth error strings, service keys or private report data to screens/logs.
- Disabled product features return `FEATURE_DISABLED` from the backend as well as being hidden/disabled in UI. UI visibility is not authorization.
- A block must be enforced in discovery/feed/connection/chat queries at the backend, not only by hiding a card.
- Report creation is private to the reporter and authorized safety staff. The reported user must not learn the reporter's identity through the client contract.
- The `DemoRepository` should behave like the safe DTO shape, use synthetic data, label demo mode, and persist only local test state. It must not mimic school verification or real-user moderation.

## Provisional database domains — do not migrate on Day 1

After PRD review, the likely minimal domains are campuses, profiles, consent records, interests/groups, moderated posts/polls/reactions, reports/blocks and in-app notifications. Connections and messages are gated. Do not create an expansive schema from the screenshots or the separate 84-hour Drive plan. Every exposed Supabase table must have deliberate grants, RLS and positive/negative tests before a screen uses it.

## Local-vs-hosted behavior

- `demo` mode must work with no cloud account or network after package setup.
- `local-supabase` points only to a developer-controlled local stack. Android hardware uses the machine's private LAN IP, not `localhost`; never expose development services publicly.
- A hosted Supabase free plan is optional and must not be assumed permanent or required. Stop if setup asks for a card, paid trial, SMS provider or upgrade.
- No real student signup, ID-upload verification or production messaging is enabled by this Day 1 contract.

## Day 4 auth/session implementation note

The Day 1 `SessionProfile` shape above remains provisional; PRD-dependent onboarding and verification values are not populated by the Day 4 app. At the Day 4 checkpoint, the implemented client session DTO was intentionally narrower (`userId` and `isDemo` only), and the only private profile database column was `user_id`. Day 5 and Day 6 later added allow-listed owner-only onboarding/profile fields as documented below. Authenticated profile APIs still accept no caller-selected user ID. The development fixture is an explicit `signInWithDemo` action, not a fake email/password account; email/password auth is handled only by the local Supabase adapter. Do not treat the local fixture as a server-authenticated student.

## Day 3 runtime implementation note

`apps/mobile/src/backend/types.ts` now implements a compact `BackendRepository` for campus options, interests, groups, fictional member examples, and the local campus-filter preference. `DemoBackendRepository` reads deterministic in-app fixtures and uses the existing local key-value storage abstraction; it performs no network calls. `LocalSupabaseBackendRepository` reads only the read-only synthetic catalog tables, shares the same Supabase client as local Auth, and stores the campus filter locally rather than on a user profile. `EXPO_PUBLIC_BACKEND_MODE=demo` is the explicit offline mode; `local-supabase` is optional and falls back to demo in a development build when local settings are unavailable. The backend mode banner distinguishes the fixture from local database mode. See `docs/DAY3_BACKEND.md` for the attempted local-stack startup commands, fallback decision, lifecycle instructions, and reference guide.

## Day 6 private profile/settings implementation note

`apps/mobile/src/profile/types.ts` defines the owner DTO and runtime allow-list for display name, sample campus, pronouns, short bio, catalogue interests, restricted/campus visibility, profile-card display choices, and two optional in-app preferences. `get_my_profile()` and `update_my_profile(jsonb)` take no user ID and derive ownership from `auth.uid()`; direct profile writes remain revoked. Defaults are `restricted`, hidden campus/interests, and optional in-app preferences off. Preferences do not enable push delivery. Owner-only milestones are derived locally from the private DTO and are not exposed by the public-profile projection.

For local Supabase account deletion, the mobile repository invokes `delete-my-account` without an ID. The trusted Edge Function validates the bearer token and calls the Auth Admin API with a server-only service-role key. The deletion scope, local-demo deletion behavior, outstanding JWT caveat, and unapproved safety-evidence proposal are documented in `docs/DAY6_PROFILE_SETTINGS.md`; do not claim broader deletion or an approved exception.
