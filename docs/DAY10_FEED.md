# Day 10 — Feed, polls, and composer

Status: implemented on the Day 10 branch. The original PRD v3 and its Ugandan English/Luganda glossary were still unavailable during this work, so UI copy stays plain English and no unverified slang is used.

## Shipped

- Replaced the Home `ComingSoonScreen` with a real feed surface using the supplied purple/lavender reference palette and native components rather than flattened screenshot backgrounds.
- Added `FeedList`, `FeedPostCard`, `PollCard`, `DailyQuestionCard`, and `PostComposerSheet` under `apps/mobile/src/components/feed/`.
- Feed states include initial loading, refresh, pagination, empty, retryable/non-retryable error, and a connection-unavailable banner. The UI drops the entire malformed page if any item is not approved; `LocalSupabaseUgcRepository` also rejects non-approved feed DTOs.
- Poll choices are full-row accessible radios. A saved vote is shown only as the current user's selection; the public DTO contains no vote totals. Support reactions expose progress, saved, and safe-retry feedback.
- The campus filter is intentionally profile-bound: the API derives campus from `auth.uid()` and does not allow the client to select another campus. The UI explains that boundary rather than offering a misleading cross-campus selector. “All posts” and “Polls” are local view filters.
- The composer supports text and polls, validates the Day 9 limits, keeps a user-scoped local draft, preserves its idempotency key through failed retries, and gives the author pending/approved/rejected/removed status with a manual “Check status” retry. The latest private status is reloaded from the owner-only `community_posts` RLS projection.
- Interest tags are selectable in the composer as a clearly labelled local preview only; the current Day 9 write contract does not accept tags. Story sharing is disabled. Photo, video, music, stories, daily-question answers, and public replies remain unavailable until moderation is operational.
- Report buttons open an explicit notice; this prototype does not send reports or notify a moderator. Do not use it as a live safety-reporting channel.
- Added a deterministic local `DemoUgcRepository` with synthetic approved sample text/poll cards for trying reactions and votes. New demo text and polls stay private/pending, are locally persisted where storage works, and cannot be promoted into the public fixture. `LocalSupabaseUgcRepository` is now wired through the shared runtime; demo and unavailable adapters implement the same typed boundary.

## Safety and scope decisions

- Public feed visibility remains approved-only. Pending author content is never appended optimistically to the feed.
- Public feed DTOs remain identity-free and omit campus, poll totals, and reaction totals. Demo cards are marked `SAMPLE` and use a generic community label.
- The server-side campus boundary remains authoritative. The composer displays the campus from the owner's onboarding profile and does not send campus data to a write method.
- Story sharing and media cannot be triggered from the composer. Daily-question open text answers and public replies are gated rather than locally faked.
- No package was added. No paid media, storage, moderation, or API service was integrated. Interest tags are not represented as published data.
- The supplied dark/green planning token document was not adopted because it conflicts with the supplied purple/light screenshots and existing tokens.

## Sector repository review

Targeted GitHub metadata and source review was completed on 2026-11-29. These are relevant high-adoption references, not a global ranking or a full license/security audit. No source code was copied and no dependency was added.

| Repository | Source reviewed | Pattern used as reference |
|---|---|---|
| [bluesky-social/social-app](https://github.com/bluesky-social/social-app) | `src/state/queries/feed.ts`, feed/post components | Keep feed reads separate from mutations; use explicit pagination state. |
| [react/react-native](https://github.com/react/react-native) | `FlatList`, `Pressable`, `TextInput` | Use platform-native list, focus, and input primitives. |
| [callstack/react-native-paper](https://github.com/callstack/react-native-paper) | radio button item/components | Make the whole poll option selectable and expose radio state. |
| [TanStack/query](https://github.com/TanStack/query) | retryer implementation | Keep retries/cancellation tied to a stable request intent; this app uses its existing idempotent repository boundary, not TanStack Query. |
| [callstack/react-native-testing-library](https://github.com/callstack/react-native-testing-library) | `render` and accessible queries | Test roles, labels, selected/disabled states, and user flows. |
| [Rocket.Chat.ReactNative](https://github.com/RocketChat/Rocket.Chat.ReactNative) | message composer components | Separate composer presentation from repository writes. |
| [expo/expo](https://github.com/expo/expo), [gorhom/react-native-bottom-sheet](https://github.com/gorhom/react-native-bottom-sheet) | keyboard controller/handling examples | Check keyboard-aware sheet behavior; no additional bottom-sheet package was adopted. |
| [Shopify/flash-list](https://github.com/Shopify/flash-list), [mastodon/mastodon](https://github.com/mastodon/mastodon) | list props, reporting-related paths | Consider list and reporting patterns only; no dependency or source code was adopted. Mastodon is AGPL-3.0 and no Mastodon code was used. |

## Validation and remaining device check

- `cd apps/mobile && npm run check`: **pass** — TypeScript, ESLint, and 30 Jest suites / 171 tests. Targeted cases cover demo approved-only visibility, owner-only statuses, idempotent create/reaction/vote behavior, accessible polls, composer validation, offline feed retry, duplicate-submit prevention, safe retry, report entry, and campus-bound filtering.
- The status projection selects only `id, post_kind, body, created_at, moderation_state` from `community_posts`. The exact migration policy is `community_posts_author_read` (`FOR SELECT TO authenticated USING ((select auth.uid()) = author_user_id)`); the table has RLS enabled and forced, authenticated users have `SELECT` but no direct write grants, and the allow/deny SQL suite covers own pending/rejected/removed rows versus another author's rows. The owner-status query therefore relies on the verified owner-only policy and never supplies a client-selected author ID.
- The Expo web preview started with `npx expo start --web --host lan --port 8081`, listened on `0.0.0.0:8081`, produced a successful “Web Bundled” result, and returned HTTP 200 for `/`. Expo logged a React Native DevTools update warning and one aborted HTTP render request; the web bundles subsequently completed and the server stayed running.
- `git diff --check`: **pass** after final validation.
- React Native tests use a compact 360 dp safe-area fixture and assert `KeyboardAvoidingView`/scroll keyboard behavior. No Android SDK, emulator, or physical handset is available in this workspace, so a real small-screen Android keyboard pass remains a manual follow-up.
- Existing Day 9 Supabase/Postgres limitation remains: the native local Supabase stack was not available, and the earlier PGlite replay is not native Supabase validation. Run the migration/test suite on a full local stack before release.
- Moderation staffing, report handling, safeguarding operations, and PRD/legal approval are not implied by these UI flows.
