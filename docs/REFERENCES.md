# GitHub reference due diligence — 20 repositories

Checked: **2026-11-29 UTC** through GitHub's repository metadata and README endpoints. Selection favors high-adoption projects in the React Native/Expo, social/community, Supabase/Postgres, pagination, and test-tool sectors relevant to ChapChap. The table is roughly ordered by the snapshot's star counts within this relevance filter. Stars are a changing popularity signal, not an objective “best” ranking. The checks covered project metadata, license metadata where available, recent push time, and README entrypoints—not a complete security, architecture, or licensing audit.

No repository was cloned, vendored, installed, or copied into this app. No dependency was added. Refer to upstream patterns only; inspect the exact source file and compatible release before any future code or dependency decision. A public GitHub repo does not automatically grant permission to copy code.

## Selected 20

| # | Repository | Stars snapshot | License metadata | Relevance and Day 7 decision / guardrail |
|---:|---|---:|---|---|
| 1 | [react/react-native](https://github.com/react/react-native) | 127,027 | MIT | Native component and accessibility behavior; keep group cards and filters accessible without introducing a new package. |
| 2 | [supabase/supabase](https://github.com/supabase/supabase) | 115,615 | Apache-2.0 | Platform and Postgres-first data patterns; use a narrowly scoped SQL RPC and keep client access behind RLS. |
| 3 | [expo/expo](https://github.com/expo/expo) | 53,872 | MIT | Expo SDK/runtime conventions; preserve the installed SDK and avoid paid build dependencies. |
| 4 | [TanStack/query](https://github.com/TanStack/query) | 50,716 | MIT | Server-state pagination/caching concepts; use a small repository method for this slice rather than add a second state layer. |
| 5 | [mastodon/mastodon](https://github.com/mastodon/mastodon) | 50,590 | AGPL-3.0 | Social visibility/blocking reference; apply the principle of enforcing block/privacy server-side, without copying or incorporating AGPL code. |
| 6 | [discourse/discourse](https://github.com/discourse/discourse) | 48,138 | GPL-2.0 | Community groups/moderation reference; use the teen-safe community scope only, not forum product code or license-dependent snippets. |
| 7 | [PostgREST/postgrest](https://github.com/PostgREST/postgrest) | 27,769 | MIT | Postgres-backed API/RLS boundary reference; keep data selection and authorization server-side rather than query tables from the UI. |
| 8 | [react-navigation/react-navigation](https://github.com/react-navigation/react-navigation) | 24,529 | Unknown (no SPDX metadata) | Navigation patterns underlying Expo Router; keep the existing route shell and verify the actual license before any reuse. |
| 9 | [meta/relay](https://github.com/meta/relay) | 18,986 | MIT | Cursor-pagination model for comparison; use simple Postgres keyset pagination here because this app does not use GraphQL/Relay. |
| 10 | [bluesky-social/social-app](https://github.com/bluesky-social/social-app) | 18,420 | MIT | Large social-client/feed decomposition; borrow no product mechanics—teen discovery remains group-only, not person/swipe discovery. |
| 11 | [software-mansion/react-native-reanimated](https://github.com/software-mansion/react-native-reanimated) | 11,107 | MIT | UI-thread animation patterns; Day 7 does not add animation because it must not gate discovery success. |
| 12 | [Shopify/flash-list](https://github.com/Shopify/flash-list) | 7,254 | MIT | Virtualized large lists; retain the existing `ScrollView` for the bounded fixture/catalogue and profile before adding a list dependency. |
| 13 | [software-mansion/react-native-gesture-handler](https://github.com/software-mansion/react-native-gesture-handler) | 6,808 | MIT | Native gesture handling; no swipe mechanic is added to teen discovery. |
| 14 | [supabase/supabase-js](https://github.com/supabase/supabase-js) | 4,620 | MIT | Typed client/RPC calls; invoke the authenticated discovery RPC and never ship a service-role key. |
| 15 | [expo/examples](https://github.com/expo/examples) | 3,763 | MIT | SDK-version-specific Expo wiring; retain existing project configuration rather than transplant an example app. |
| 16 | [callstack/react-native-testing-library](https://github.com/callstack/react-native-testing-library) | 3,430 | MIT | Behavior- and accessibility-oriented UI tests; assert campus/interest filters, retry, and duplicate-free rendering. |
| 17 | [mattermost/mattermost-mobile](https://github.com/mattermost/mattermost-mobile) | 2,751 | Apache-2.0 | Mature mobile community-client patterns; chat is outside this Day 7 slice and remains gated. |
| 18 | [supabase/cli](https://github.com/supabase/cli) | 2,475 | MIT | Local migration/test lifecycle; use only if a free local container runtime is available. |
| 19 | [Rocket.Chat/Rocket.Chat.ReactNative](https://github.com/RocketChat/Rocket.Chat.ReactNative) | 2,425 | MIT | Mobile community/chat UX reference; no messaging SDK, direct-message flow, or dependency is added. |
| 20 | [theory/pgtap](https://github.com/theory/pgtap) | 1,178 | Unknown (no SPDX metadata) | PostgreSQL test framework; Day 7 authorization coverage uses pgTAP allow/deny assertions and synthetic identities. |

## Patterns applied to Day 7

- The server applies campus/interest, approved moderation state, owner visibility/account state, and bidirectional block exclusions **before** page ordering. The mobile app receives a projection, never `SELECT *` or an author/profile row.
- Ordering is intentionally non-personalized and explainable: `lower(trim(title))` with the stable `C` collation, then group `id`. The opaque keyset cursor is bound to the selected filters; no engagement, popularity, attractiveness, age, or romantic score is calculated.
- pgTAP assertions cover signed-in/anonymous access, owner-scoped campus and membership privacy, blocks in both directions, hidden/suspended owners, hidden/pending content, DTO allow-list, cursor continuity, and absence of duplicates. UI tests use accessible roles/names. App tests do not substitute for running RLS tests on Postgres.
- No list, query-cache, animation, navigation, social-feed, messaging, or moderation dependency was added. `docs/DAY7_DISCOVERY.md` records the product/design decisions and actual validation status.

## Earlier targeted source review

The Supabase RLS guide and user-data guide were reviewed for the Day 6 work. They emphasize that grants and RLS are separate controls, recommend explicit least-privilege grants/policies, and keep Auth metadata out of the trusted profile boundary. The React Native Testing Library accessibility behavior and v14 skill were also reviewed; prefer accessible roles/names and user-visible behavior tests. These docs informed the current patterns, but do not amount to a full audit of the repositories in the table.

## Limitations / next validation

- All star counts are a single 2026-11-29 UTC snapshot and will change.
- GitHub license metadata is not a license review; React Navigation and pgTAP returned no SPDX identifier. Verify repository `LICENSE` files, package transitive licenses, supported Expo/RN versions, issue/release activity, and local build behavior before adopting any code/package.
- README entrypoints/metadata are not a substitute for reading the exact implementation file; this list is a research guide, not a security audit or a claim that every architecture fits ChapChap.
- Supabase database execution still depends on a working local Postgres/container runtime; static SQL inspection cannot prove runtime RLS behavior.

## Day 11 focused connection/request source review

Checked 2026-11-29 through GitHub metadata and exact upstream source paths. This is a focused implementation-pattern review, not a complete security, license, or product audit. No code was copied and no dependency was added.

| Repository | Exact source reviewed | Reference only; not adopted as product behavior |
|---|---|---|
| [mastodon/mastodon](https://github.com/mastodon/mastodon) — AGPL-3.0 | `app/controllers/api/v1/follow_requests_controller.rb`, `app/services/authorize_follow_service.rb`, `app/services/reject_follow_service.rb`, `app/services/block_service.rb`, and request specs | Owner-scoped pending request transitions, explicit accept/reject authorization, and block-aware relationship handling. No Mastodon code or follow mechanic was transplanted. |
| [humhub/humhub](https://github.com/humhub/humhub) — license API metadata `NOASSERTION` | Friendship model, request/manage controllers, and unit tests | Explicit directed states, uniqueness/duplicate handling, and test organization. HumHub license metadata was not treated as permission to copy. |
| [matrix-org/synapse](https://github.com/matrix-org/synapse) — Apache-2.0 | Room membership handler and membership tests | Serialized membership mutation and deny-case testing; rooms/invites are not equivalent to ChapChap connections. |
| [bluesky-social/social-app](https://github.com/bluesky-social/social-app) — MIT | `src/components/hooks/useFollowMethods.test.ts` | Mutation success/failure testing; no social-follow product mechanic was adopted. |
| [diaspora/diaspora](https://github.com/diaspora/diaspora) | Repository tree search | No obvious friendship/request implementation was surfaced in the focused tree search; no source was adopted. |

Applied principles: keep one directed relationship row per pair, require recipient authorization for transitions, recheck current block/eligibility server-side, persist idempotency outcomes, and test denies as well as happy paths. ChapChap-specific decisions come from the current user request and existing local schema, not from upstream product behavior.

## Day 12 focused report/moderation source review

Checked 2026-11-29 by reviewing targeted public source excerpts. This is a pattern review, not a verified top-ten ranking, complete source audit, licensing review, or recommendation to import these products' policies. No code was copied and no dependency was added.

| Repository | Exact source reviewed | Pattern considered; not adopted as product behavior |
|---|---|---|
| [mastodon/mastodon](https://github.com/mastodon/mastodon) | `app/controllers/api/v1/reports_controller.rb`, `app/controllers/admin/reports/actions_controller.rb` | Report parameter allow-lists, report rate-limit family, and explicit moderator authorization. |
| [discourse/discourse](https://github.com/discourse/discourse) | `app/controllers/reviewables_controller.rb` | Review queue filter validation and visibility permissions checked server-side. |
| [NodeBB/NodeBB](https://github.com/NodeBB/NodeBB) | `src/controllers/write/flags.js`, `src/user/blocks.js` | Report access boundaries, actor/target checks, and reusable block filtering. |
| [LemmyNet/lemmy](https://github.com/LemmyNet/lemmy) | `crates/api/api/src/reports/post_report/create.rs`, `resolve.rs` | Trimmed reason validation, target availability, and moderator-only resolution. |
| [misskey-dev/misskey](https://github.com/misskey-dev/misskey) | `packages/backend/src/core/AbuseReportService.ts`, `ModerationLogService.ts` | Moderation actions and separate audit/log records. |
| [pixelfed/pixelfed](https://github.com/pixelfed/pixelfed) | `app/Http/Controllers/ReportController.php`, `app/Models/Report.php` | Report object/type allow-lists, duplicate/self checks, and participant checks for DM reports. |
| [bluesky-social/ozone](https://github.com/bluesky-social/ozone) | `app/reports/[id]/page-content.tsx`, `components/custom-actions/close-reports.test.ts` | Role-gated moderator actions with confirmation/revalidation tests. |
| [matrix-org/mjolnir](https://github.com/matrix-org/mjolnir) | `src/report/ReportManager.ts`, `docs/moderators.md` | Private moderator coordination and explicit permission setup. |
| [ROOST Osprey](https://github.com/roostorg/osprey) | README | Distinguish obvious automatable cases from ambiguous cases requiring human investigation. |
| [ROOST Coop](https://github.com/roostorg/coop) | `client/src/webpages/dashboard/mrt/ManualReviewQueueForm.tsx` | Assign review access to roles/individual reviewers rather than assuming a staffed queue exists. |

Applied principles: separate reporter status from report evidence, validate server-side, rate-limit writes, explicitly gate reviewer access, audit moderation decisions, and make operational gaps visible. ChapChap has no assigned reviewer, staffed review schedule, safety operations owner, or child-safety contact in this slice. These examples do not validate ChapChap's safety policies, legal obligations, or launch readiness.

## Day 13 focused chat and notification source review

Checked 2026-11-29 through targeted public source paths and excerpts. This is not a full code/license/security audit. No upstream source or package was copied or added.

| Repository/source | Exact source reviewed | Pattern considered; not adopted without ChapChap-specific checks |
|---|---|---|
| [supabase/supabase](https://github.com/supabase/supabase) | `apps/docs/content/guides/realtime/authorization.mdx` | Realtime Broadcast/Presence authorization is RLS-backed; private topics need `private: true` and public access disabled. A Realtime client sample is not a membership/block policy. |
| [supabase/supabase](https://github.com/supabase/supabase) UI-library Realtime chat | `apps/ui-library/registry/default/blocks/realtime-chat/hooks/use-realtime-chat.tsx`, `components/realtime-chat.tsx`, `components/chat-message.tsx` | Read as a UI example only. Its unqualified channel and optimistic send path lack the accepted-connection/block authorization and robust failed-send recovery required here; neither was reused. |
| [Rocket.Chat/Rocket.Chat.ReactNative](https://github.com/RocketChat/Rocket.Chat.ReactNative) — MIT | `app/containers/MessageComposer/MessageComposer.tsx`, `app/containers/MessageErrorActions.tsx`, `app/containers/RoomItem/LastMessage.tsx` | Restore user input after failure, expose explicit retry actions, and keep list previews compact. This app implements only text/local demo retries. |
| [mattermost/mattermost-mobile](https://github.com/mattermost/mattermost-mobile) — Apache-2.0 | `app/components/channel_list_row/index.tsx`, `app/hooks/handle_send_message.test.tsx` | Accessible row semantics and asynchronous send-hook tests. No Mattermost code or channel behavior was transplanted. |
| [matrix-org/synapse](https://github.com/matrix-org/synapse) | Repository status and membership/auth source paths | The repository was archived in the reviewed snapshot; it was not selected as an active client implementation. |

The absence of local Supabase/Postgres/container tooling led to fixed synthetic on-device fixtures and a fail-closed local-Supabase Chat adapter. Any later Realtime implementation needs explicit seeded-account, `auth.uid()`, accepted-connection, current-membership, block, and private-channel authorization tests before enabling the feature. See `docs/DAY13_CHAT_NOTIFICATIONS.md` for exact runtime and test boundaries.
