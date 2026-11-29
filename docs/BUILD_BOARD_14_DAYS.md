# ChapChap 14-day build board — 70 focused hours

Date: 2026-11-29
Status: Day 13 implementation and app checks are complete on the active branch. Day 14 regression/handoff remains. Public launch remains gated on the original PRD v3, named safety operations, staffed review coverage, and a child-safety contact; no response-time promise is configured.

## Time and ownership rule

**14 days × 5 focused hours/day = 70 total hours.** Time is sequential and counted once. The Backend Agent, UI Implementer, and Shared/Human labels identify the primary owner for each block; they are not parallel hours. If one agent owns both backend and UI, it should complete a narrow vertical slice rather than count concurrent work twice. The backend is the lead lane, but the user-facing screens must still be implemented, not replaced with screenshots.

Default priorities if time is cut: (1) safety and privacy gates, (2) auth/authorization and deny-case tests, (3) Discover, (4) approved text/poll feed, (5) UI states/accessibility, (6) optional animation polish. Do not borrow time by skipping RLS/safety tests.

## Day-by-day board

| Day | Hours | Focus / primary components | Acceptance gate |
|---|---:|---|---|
| 1 | 5 | Product/policy decision; zero-cost tool audit; repo/Drive/PRD audit; 44-PNG inventory; top-15 GitHub reference audit; component/API repository contracts; docs/DECISIONS.md. | PRD v3 explicitly requested if missing; 70-hour scope and no-cost fallback recorded; 44 screenshot names mapped; no paid tool selected; no product data invented. |
| 2 | 5 | Expo + React Native + TypeScript project foundation; design tokens; safe area; AppShell; five-tab navigation; Button/TextField/Chip/Toast/Skeleton/EmptyState primitives. | App starts in local demo mode; Home/Discover/Mukwanos/Chats/My Space routes work; no secrets or paid dependencies; design tokens have a documented source. |
| 3 | 5 | BackendRepository abstraction; local Supabase attempt (45-minute limit); fixture/offline adapter; migration conventions; safe synthetic campus/group seed. | App runs without cloud; local backend only if free runtime is available; demo is clearly labeled; no real student records/photos. |
| 4 | 5 | Auth/session boundary; local test account; safe session/profile DTO; login/signup states; own-profile RLS/deny tests. | Anonymous and cross-user access denied; no paid SMS/email; no production bypass; session does not expose sensitive profile fields. |
| 5 | 5 | Campus selector; age/consent checkpoint; server-owned verification state; onboarding/profile setup/interests; save/resume. | Campuses Bweyogerere, Namugongo, Lugazi; no client-set verification; PRD-dependent consent fields marked unresolved if PRD still unavailable. |
| 6 | 5 | My Space/profile overview/edit; privacy preferences; in-app notification preferences; private badges; account deletion contract. | Allow-listed profile edits; restricted visibility default; no visitor tracking, popularity ranking or precise location; deletion limitations documented. |
| 7 | 5 | Discover backend contract/query; group/interest/campus filtering; deterministic cursor pagination; block/visibility exclusion; RLS allow/deny tests. | Safe allow-listed results; no romantic scoring; no private-field leakage; cursor tests have no duplicates. |
| 8 | 5 | Discover UI: header, filters, group/community cards, fallback art, paging, empty/error/offline states; reduced-motion-safe animation. | Screen compared to actual `discover.png` references; animation is not success-only feedback; no teen romantic swipe endpoint. |
| 9 | 5 | Feed backend: approved posts, polls/votes, reactions, moderation state, idempotency and cursor paging. | Public reads contain approved content only; denied/pending cases tested; no media uploads without reviewed moderation/storage. |
| 10 | 5 | Feed UI: feed list/cards, composer, polls/daily question, empty/error/offline/retry states; PRD vocabulary check. | Create/retry does not duplicate; pending state visible; copy comes from PRD glossary; stories/video/open replies remain gated. |
| 11 | 5 | **Implemented** — Mukwanos are accepted non-romantic campus connections with explicit request/accept/decline/list flows; false-by-default teen romantic gates; no romantic action endpoints. | Repeated, self, ineligible, cross-campus, and bidirectionally blocked actions are covered by server SQL tests; the current regression file passes 61 pgTAP-compatible PGlite assertions. Super Nkusiimye's two-per-day rule remains a possible future adult-only note subject to legal/store review. |
| 12 | 5 | **Implemented — release-gated** — Safety Centre; private report/block; moderator roles/actions; audit; content removal/suspension; cross-surface block propagation. | Reporter privacy and moderator authorization tested; report/block appear in active user surfaces; no unsupported response SLA. No moderator, staffed review schedule, safety owner, or child-safety contact is provisioned; public launch is blocked until those are configured. |
| 13 | 5 | **Implemented** — Chat list/thread/composer using synthetic accounts only; in-app notifications; private non-competitive badges; route integration. See `docs/DAY13_CHAT_NOTIFICATIONS.md`. | `npm run check` passed (42 suites / 220 tests); Expo web export passed. Real/local-Supabase Chat remains disabled; local demo enforces accepted connection, membership/block, and idempotent retry. No paid push, calls, location or media controls. |
| 14 | 5 | Clean setup/regression; migration/RLS tests; end-to-end core path; Android/web preview; local debug APK only if free local SDK exists; docs/handoff. | Exact test results recorded; no unresolved critical security failure called “passed”; no public-launch claim; offline demo remains usable. |

## Day 1 five-hour breakdown

| Time | Owner | Task | Evidence/deliverable |
|---|---|---|---|
| 0:00–0:30 | Shared | Confirm safe non-romantic scope, zero budget, campuses, feature gates and PRD dependency. | Decisions recorded in `docs/DECISIONS.md`. |
| 0:30–1:15 | Shared | Inspect current branch/repo and search workspace + Drive for PRD and exact design folder. | Repo audit and source status; PRD missing is explicitly requested, not guessed. |
| 1:15–2:00 | Backend | Check existing Node/npm/JDK/ADB/container/Supabase tooling without installing or purchasing anything. | Environment table in decisions; free fallback selected for missing tools. |
| 2:00–3:00 | Backend | Review the 15 selected GitHub repositories' public metadata/README and classify by pattern, license and future day. | `docs/REFERENCES.md`, with checked-on date and limitations. |
| 3:00–4:15 | UI + Backend | Map exact PNG names to components; define the repository/API boundary and unresolved field list. | `docs/COMPONENT_SCREEN_INVENTORY.md` and `docs/API_CONTRACTS.md`. |
| 4:15–5:00 | Shared | Write/validate 14-day task board, run docs/count checks, present blockers and next gate. | `docs/BUILD_BOARD_14_DAYS.md`; ask owner for PRD v3 and resolve conflicting Drive plan. |

## Daily evidence/report template

At the end of each day, record:

1. Components and exact files changed.
2. Migrations/functions and security policies changed, if any.
3. Test command(s) and exact pass/fail output; never claim a test that was not run.
4. Features enabled, disabled or demo-only.
5. Design screenshot names actually inspected.
6. Blockers and the no-cost fallback taken.
7. Remaining time and the next smallest safe task.

## Day 1 blockers that stop schema freeze or real-user launch

- The actual PRD v3 document is not yet accessible. Request it before locking profile fields, consent wording, verification workflow, content rules, or all feature names.
- A separate 14-day Google Drive plan says 84 hours and includes real-student launch/paid service features. It conflicts with this 70-hour no-cost safe scope. Do not blend scopes without the owner's decision.
- This workspace has no JDK, ADB/Android SDK, local container runtime or Supabase CLI. Current sandbox can document and prepare the app but cannot run an Android build or local Supabase stack. Use Expo/demo mode here; later test with free local tooling on a developer machine.
