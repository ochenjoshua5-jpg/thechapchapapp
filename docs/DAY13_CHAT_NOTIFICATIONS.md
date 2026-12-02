# Day 13 — Local chat, in-app notices, and private badges

Status: implemented with **local development fixtures only**. Chat and notification repositories fail closed in local-Supabase and unavailable modes. No public-user messaging path or Realtime channel is enabled. This is not a production messaging or notification service.

## Chat boundary and UI

- `apps/mobile/src/chat/` defines actor-free repository methods, typed messages/threads, bounded text input, safe errors, local conversation fixtures, an on-device adapter, and a fail-closed adapter. Offline access requires the exact development-only guest-session marker.
- A fixture appears only when its seeded peer is an accepted Mukwano, the caller and peer are current fixture members, and neither side is blocked. Reads, mark-read, and sends all repeat these checks. Conversation IDs not in the fixed fixture catalog are denied. The chat repository does not accept a caller-selected sender/actor ID.
- The local fixture starts with no accepted chats: Ari's incoming request is initially pending. Accepting it in Mukwanos makes the existing Ari thread available. Kito and Nia do not appear merely because they are listed in local fixtures; a current accepted relationship is required. No “new chat,” stranger search, public profile DM, or arbitrary target-ID path is present.
- Messages are plain text only, capped at 500 Unicode code points. The offline adapter serializes writes in local storage and keeps a retry ledger. Reusing a key for the same conversation/body replays one message; reusing it for different content is rejected. The composer retains failed text and retries with the same key unless the user edits the draft.
- `apps/mobile/src/components/chat/` supplies list rows, bubbles, a composer, list/search/unread filters, an accepted-connection empty state, a conversation thread, sending and failure/retry UI. `app/(tabs)/chats.tsx` uses the screen; the UI requires the offline development mode, an exact guest session, and its local repository before calling the chat API.
- No calls, online status, precise location, voice notes, attachments, disappearing media, or encryption claims were added.

## Backend and future Supabase gate

No local Supabase/Postgres/container runtime was available during this slice. The offline path therefore uses fixed on-device fixtures. Runtime selection keeps `DisabledChatRepository` for both local-Supabase and unavailable modes; selecting local Supabase does **not** open an unreviewed client-side chat path.

A future local-Supabase chat must remain disabled until reviewed server-side checks enforce the seeded-account allow-list, current `auth.uid()`, accepted connection, channel membership, bidirectional block state, and per-operation authorization for list/read/mark-read/send. Any Realtime channel must be private (`private: true`, public access off) and have reviewed policies on Supabase Realtime authorization data before joining. Do not try to enable RLS on the managed `realtime.messages` table in an application migration. The existing UI/local-fixture checks are not a substitute for these database policies.

## In-app notices and badges

- `SafeNotification` is allow-listed to `id`, `kind`, `title`, `body`, `createdAt`, and `isRead`. Fixture copy is generic. The offline adapter persists only a validated set of read notice IDs; no sender, message, report, or target detail is stored in or returned by a notice payload.
- `app/profile/notifications.tsx` opens the private “What’s new” list from My Space and Settings. It supports category filters, mark-one-read, mark-all-read, unread indicators, empty/loading/error states, and a clear real-account disabled state. The unread count appears only in the signed-in owner's My Space; it is a private notice count, not a rank or popularity metric.
- Existing in-app preference switches remain private profile preferences and default off. They do not start push, SMS, email, or background delivery. `DisabledNotificationsRepository` rejects every method outside the offline runtime.
- Profile milestones remain owner-only and are derived from the owner's bio/interests. They carry no points, ranks, score, leaderboard, or public popularity signal. No notification or milestone service contacts another user.

## Focused repository review

This slice was informed by targeted source review, not a complete security/license audit or an objective ranking. No upstream code or dependencies were copied or added.

- Supabase Realtime authorization guide: private-channel configuration and RLS-backed authorization are required; the reviewed UI-library chat sample's unqualified channel/optimistic send pattern was not reused.
- Rocket.Chat React Native message composer/error actions: useful input restoration and explicit failed-send/retry affordances.
- Mattermost Mobile channel-list row and send-hook tests: accessibility and asynchronous mutation test patterns.
- The task's teen-safety and launch constraints take precedence over any upstream product behavior. See `docs/REFERENCES.md` for the broader Day 13 source paths and limitations.

## Validation

Validation on this branch:

- `cd apps/mobile && npm run check`: **pass** — TypeScript, ESLint, 42 Jest suites / 220 tests.
- `cd apps/mobile && npx expo export --platform web`: **pass** — web bundles include both the Chats tab and `/profile/notifications`. A web export is a bundling check, not a native build or local-Supabase authorization test.
- Acceptance-specific tests cover the disabled API gate, missing/incorrect demo identity, accepted connection visibility, unaccepted/unknown and blocked access, lost-ack and concurrent idempotent retries, generic notification payloads, read-ID-only storage, private unread state, and no real-account repository calls.
- Native Supabase/Postgres, Realtime authorization, device delivery, and push-provider tests were not run; no local stack or delivery service was configured.
