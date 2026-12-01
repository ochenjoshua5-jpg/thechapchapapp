# ChapChap — 1-Week Build Playbook: 2 Hours/Day (14 Focused Hours)

**Product:** ChapChap — Android-first school community pilot for Naalya Schools (campuses: Bweyogerere, Namugongo, Lugazi).
**Stack (locked):** Expo SDK 58 + React Native 0.88 + TypeScript + Expo Router + Supabase (Auth/Postgres/Storage/Realtime/Edge Functions). Already in repo: working offline demo + local Supabase path; 42 Jest suites / 220 tests pass; package id `ug.chapchap.preview`; no APK/AAB yet; no hosted backend; no public release.
**Branch:** work only on `arena/488d9fcf-thechapchapapp`. Do not switch branches. Do not commit/push unless asked.

---

## 0. The honest target for 14 hours (read before building)

Fourteen hours (7 days × 2 hours) is enough for a **polished, internal-release Android preview in teen-safe, non-romantic community mode**, not a public Production-track app. Do not promise “perfect production” or public store approval at the end of the week.

**End-of-week deliverable:** a fully navigable Android preview (signed build via local Android SDK or free EAS build) covering:

1. Onboarding: welcome → auth method → campus + age/consent → profile setup → completion
2. Discover: campus groups / interests / campus content (teen-safe, no romantic swipe/match)
3. Home feed: approved text + polls only, composer, reactions
4. Safety: report, block, privacy settings, account deletion
5. My Space: profile, settings, notifications
6. Every screen has loading / empty / error / offline / disabled states
7. Tokenized design matched to the ChapChapreq PNGs (#7957FF primary purple, Manrope/Inter type, 48dp tap targets, safe areas, Reduce Motion)
8. Supabase contracts with RLS + allow/deny tests; client uses publishable key only
9. Play Store listing package ready: privacy policy, data-safety form, content-rating draft, screenshots, feature graphic, Internal Testing upload ready

**Not in 14 hours:** public Production release, real SMS/email delivery, staffed moderation, romantic/dating features, real-user chat, photo/video uploads, push notifications, iOS release, legal/compliance certification. Public release additionally requires Ugandan counsel (Data Protection and Privacy Act 2019, children’s data) and Google Play/App Store policy review before any real student data is collected.

**Timebox rule (hard):** every day is exactly 2 hours. Slots are fixed and spaced — stop when the slot ends, write the end-of-day handoff, resume the next day. Never borrow time from another day. If a security/acceptance check fails, defer an optional feature; never skip RLS, safety, or tests.

---

## 1. Research foundation: top 10 sector repositories + top 20 UI/UX repositories

Researched 30 Nov – 1 Dec 2026 via GitHub public API (`api.github.com/repos/<owner>/<repo>`) and public aggregates. Star counts are an adoption signal at research time, not a quality ranking; re-verify before citing externally. Repos marked ≈ were rate-limited during live verification — treat as approximate.

### 1.1 Top 10 GitHub repositories in this sector (social / community / discussion platforms)

| # | Repository | Stars (researched) | Language | License | What ChapChap borrows |
|---|---|---|---|---|---|
| 1 | tootsuite/mastodon | 50,617 | Ruby | AGPL-3.0 | Author-owned posts, home/discover timelines, instance/community scoping, moderation, report/block, rate limiting |
| 2 | discourse/discourse | 48,142 | Ruby | GPL-2.0 | Trust levels before privileges, topic/post structure, flagging, user summaries, moderation states |
| 3 | flarum/flarum | 16,446 | PHP | MIT | Lightweight tags, extensions mindset, simple discussion UI |
| 4 | lemmynet/lemmy | 14,695 | Rust | AGPL-3.0 | Communities/groups, voting/reactions, moderation log, community-level filters |
| 5 | misskey-dev/misskey | 11,412 | TypeScript | AGPL-3.0 | Notes/reactions model, real-time feel, pages/collections |
| 6 | pixelfed/pixelfed | 7,157 | PHP | AGPL-3.0 | Media-first handling, collections, content warnings, private media + signed access |
| 7 | humhub/humhub | 6,797 | PHP | – | Spaces/campus hubs, activity stream, modules, profiles |
| 8 | remark42/remark42 | ≈5,600 | – | – | Nested comments, voting, simple admin moderation panel |
| 9 | isso/isso | ≈5,300 | – | – | Lightweight commenting, moderation queue, email-free simplicity |
| 10 | friendica/friendica | 1,704 | PHP | AGPL-3.0 | Contact groups, privacy aspects, cross-contact visibility rules |

**Sector lessons baked into this playbook:** community scope first (campus > individual), author ownership of content, visibility rules before ranking, moderation states (pending/approved/rejected/removed), report+block with audit trail, rate limits on abuse-prone endpoints, and no romantic ranking for minors.

### 1.2 Top 20 GitHub repositories in UI/UX design (polish reference)

| # | Repository | Stars (researched) | License | How ChapChap uses it |
|---|---|---|---|---|
| 1 | shadcn-ui/ui | 129,590 | MIT | Copy-paste accessible components; token-first Tailwind styling; Radix-style accessible primitives (focus management, ARIA, keyboard nav) |
| 2 | ant-design/ant-design | 100,445 | MIT | Form validation patterns, density, empty/loading/skeleton states, toast patterns |
| 3 | mui/material-ui | 99,431 | MIT | Material token system, elevation, component state matrix (default/hover/focus/disabled/error) |
| 4 | tailwindlabs/tailwindcss | 99,020 | MIT | Design-token file (colors, spacing, radius); #7957FF ChapChap purple as the primary token |
| 5 | chakra-ui/chakra-ui | 40,760 | MIT | Theme constraints, mode-aware surfaces (light feed vs darker Discover/onboarding), accessible hooks |
| 6 | mantinedev/mantine | 32,043 | MIT | Form hooks, notification system, color-scheme handling |
| 7 | tailwindlabs/headlessui | 28,853 | MIT | Disclosure, popover, and switch patterns for privacy settings and menus |
| 8 | microsoft/fluentui | 20,440 | – | Motion timing, state density, accessible composite controls |
| 9 | radix-ui/primitives | 19,703 | MIT | Dialog/sheet, focus trapping, and accordion primitives for onboarding steps and composer sheets |
| 10 | adobe/react-spectrum | 16,089 | Apache-2.0 | Internationalization-ready copy, screen-reader labels, accessible text fields |
| 11 | tamagui/tamagui | 14,322 | MIT | React Native + web parity for styled primitives (ChapChap is React Native-first) |
| 12 | material-components/material-web | 11,495 | Apache-2.0 | Material Design 3 color roles and motion for the Android-native feel |
| 13 | lucide/lucide | ≈ | MIT | Clean vector icon set for tabs, actions, empty states |
| 14 | framer/motion | ≈ | MIT | Reduced-motion-aware animation patterns; layout transitions |
| 15 | daisyui/daisyui | ≈ | MIT | Tailwind component patterns as cross-check, not as a dependency |
| 16 | ibm/carbon | ≈ | MIT | Data-density and empty-state illustration tone |
| 17 | primer/primer | ≈ | MIT | GitHub’s system font and token discipline |
| 18 | nativewind/nativewind | ≈ | MIT | Tailwind in React Native (only if compatible with Expo SDK 58; otherwise plain StyleSheet tokens) |
| 19 | callstack/react-native-paper | ≈ | MIT | RN accessibility and component-state patterns only — do not replace ChapChap’s custom visual design |
| 20 | shopify/restyle | ≈ | MIT | Typed RN theme/constraint system as a cross-check for token discipline |

**UI/UX research rule:** use these as *pattern references*, not code to copy. Do not add a dependency merely because it is popular. Check license + Expo SDK 58 compatibility before adding anything. Prefer the existing stack (Expo Router, lucide-react-native already installed).

---

## 2. Agent/human split for the 14 hours

| Work | Owner | Notes |
|---|---|---|
| Audience/policy gate decisions, legal counsel, school approval, consent copy, store account, Play Store enrollment | **Human** | The agent must not make legal or audience decisions |
| Backend: Supabase migrations, RLS, functions, tests, API contracts | **AI agent (backend lane)** | ~7 hours |
| Mobile UI: Expo screens, components, motion, accessibility, backend integration | **AI agent (UI lane)** or you | ~6 hours |
| Store listing assets, privacy policy text, signing, store upload | **Human + agent drafts** | ~1 hour |
| End-of-day acceptance, gate checks, go/no-go calls | **Human** | Signs off each day before the next starts |

Use one agent conversation for the whole week: paste the **Master Prompt** once, then paste that day’s prompt at the start of each 2-hour session. The agent reports exact files changed, test results, and gates at the end of every day.

---

## 3. Component build order with time allocation (fits inside the 14 hours)

| Order | Component / route | Day | Time budget | Design references | Minimum done |
|---|---|---|---|---|---|
| 1 | ADR + feature-gate list (teen-safe mode recorded) | 1 | 0.3h | `screen mpa.png`, `nav settings.png` | Written ADR stating what is OFF for minors |
| 2 | Repo audit, env, lint/test green, `.env.example` | 1 | 0.3h | — | `npm run check` passes; no secrets committed |
| 3 | Design tokens + shared primitives (Button, TextField, Toast, Skeleton, EmptyState, CampusPill, InterestChip, VerifiedBadge, ChapHeader) | 1 | 0.7h | `components.png`, `screen sample.png`, `feedback system.png`, `cards library.png` | Token file (#7957FF purple, spacing, radius, type); all primitives have focus/loading/disabled/error states |
| 4 | Five-tab route shell (Home, Discover, Mukwanos, Chats, My Space) + safe areas | 1 | 0.7h | `nav settings.png`, `screen mpa.png` | Stable active tab, 48dp targets, accessible labels, no state reset on tab switch |
| 5 | Supabase baseline: migrations, roles, publishable-key client, API contract doc | 1–2 | 1.0h | — | Fresh staging DB from migrations; `docs/API_CONTRACTS.md` |
| 6 | Auth/onboarding: welcome, auth picker, OTP entry, campus + age/consent, profile setup, interests, privacy defaults | 2–3 | 2.0h | `splash .png`, `sign in 1–3.png`, `compus selection.png`, `age verification.png`, `set up face.png`, `remaining join in screens.png`, `congrats.png` | Server-owned campus/verified status; DOB/admission number never public; resume after interruption |
| 7 | Discover backend (paginated, visibility-filtered, no romantic ranking) | 3 | 0.8h | `discover.png`, `compass hub.png` | Cursor pagination; blocked/suspended excluded; allow-listed DTO |
| 8 | Discover UI (header, filters, group/content cards, fallback images, empty/error) | 3 | 0.9h | `discover.png`, `dicover app.png`, `discover them.png`, `brina .png`, `homee.png`, `screen.png` | No broken images; deliberate fallback; Reduce Motion honored |
| 9 | Feed backend: posts/polls/reactions, moderation states, cursor pagination, private media policies | 4 | 0.8h | `home.png`, `new post.png`, `drop smth.png` | Approved-only public feed; idempotent reactions |
| 10 | Feed UI: feed cards, composer sheet, poll card, loading/empty/error | 4 | 0.9h | `home.png`, `plan.png`, `special cards.png` | Composer validation; pending/rejected states |
| 11 | Connections + chat gate (recommend: disabled contract only in pilot) | 5 | 0.6h | `chats.png`, `empty chat.png`, `active chat.png` | Gate decision recorded; if enabled: accepted-connections only, private Realtime |
| 12 | Safety: reports, blocks, moderator actions, audit, rate limits | 6 | 0.9h | `safety system.png`, `settings for you.png` | Reporter sees only own status; block removes access everywhere |
| 13 | Privacy/settings/deletion UI: Safety Centre, report sheet, block confirmation, delete account | 6 | 0.8h | `your space.png`, `profile views.png`, `badge screen.png`, `notify me.png`, `what s new.png` | No “24h SLA” copy; deletion documented |
| 14 | Hardening: migrations rebuild, full test suite, secrets audit, Android QA | 7 | 0.8h | — | All tests pass; no service-role key in bundle |
| 15 | Play Store package: signed AAB/APK, store listing draft, Internal Testing upload | 7 | 0.6h | `icon.png`, `android-icon-*.png`, `splash-icon.png` | AAB builds; privacy policy + data safety + content rating drafted |
| 16 | Final acceptance report + known-issues/launch-blockers list | 7 | 0.2h | — | Signed-off handoff |

Total: 14.0 hours.

---

## 4. The 7-day timetable (exactly 2 hours per day, fully spaced)

### Day 1 — Foundation, audience gate, tokens, route shell · 2h
| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:20 | Audience & feature-gate decision: teen-safe, non-romantic school-community pilot; record ADR (what is OFF: romantic swipe/like/match, Super Nkusiimye, stranger DMs, location, visitor tracking, popularity scores) | Human + agent | `docs/ADR-001-audience-and-gates.md` exists; gates are feature-flagged in code |
| 0:20–0:50 | Repo audit: verify Expo 58 scaffold runs, `npm run check` green, `.env.example`, no secrets, Drive asset inventory noted | Agent | App boots locally; lint/typecheck/tests pass |
| 0:50–1:20 | Design tokens + shared primitives (Button, TextField, Toast, Skeleton, EmptyState, CampusPill, InterestChip, VerifiedBadge, ChapHeader) | Agent | Token file committed; primitives have focus/loading/disabled/error states |
| 1:20–2:00 | Five-tab route shell + safe-area layout | Agent | Five routes, stable active tab, 48dp targets, accessibility labels |

**Day 1 deliverables:** ADR, gate list, route skeleton, token file, Supabase client notes (publishable key only), first API contract outline.

### Day 2 — Auth, campus verification, consent, profile setup · 2h
| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:20 | Signup states, consent text owner, data-minimization decision (no DOB/admission number in public profile) | Human | Consent copy approved; data boundary written |
| 0:20–1:00 | Backend: `campuses`, `profiles`, `consent_receipts`, `verification_challenges` migrations; RLS; server-owned verification function returning only verified/pending/rejected | Agent | Migrations apply cleanly; RLS allow/deny tests pass |
| 1:00–1:40 | UI: welcome, auth picker, OTP entry, campus + age/consent, profile setup, interests, privacy defaults | Agent | Screens follow PNG references; no production OTP bypass |
| 1:40–2:00 | Auth RLS allow/deny tests; interrupted-signup resume; invalid/reused codes rejected | Agent | Tests pass for anon, own-user, cross-user |

**Day 2 deliverables:** auth backend + RLS tests, onboarding screens, consent boundary, no real student data anywhere.

### Day 3 — Safe Discover (groups / interests / campus content) · 2h
| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:25 | Safe Discover DTO + visibility rules; explicit no-romantic-ranking rule | Agent | DTO documented; no attractiveness/gender/location ranking |
| 0:25–1:00 | Backend: cursor-paginated discover query applying eligibility, suspension, block, report rules before ranking; tests for every excluded case | Agent | Stable paging; no private-data leaks; DB tests pass |
| 1:00–1:40 | UI: Discover header, campus/interest filters, group/content cards, profile fallback, empty/error states | Agent | Uses PNG references; deliberate image fallback, never broken-image icon |
| 1:40–2:00 | Android paging/offline/retry tests; duplicate-request safety | Agent + human | No duplicates; no hidden profile leaks |

**Day 3 deliverables:** Discover backend contract + tests, Discover UI, synthetic demo data only.

### Day 4 — Home feed, composer, low-risk UGC · 2h
| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:20 | Lock content types: approved text + polls first; photos/video/stories gated | Human | Content-type lock recorded |
| 0:20–0:55 | Backend: posts/polls/reactions, accepted-terms version, moderation states, cursor pagination, idempotent reactions | Agent | Feed returns approved only; create starts pending when review required |
| 0:55–1:30 | UI: Home feed cards, composer sheet, poll card, loading/empty/error states | Agent | Uses `home.png`, `drop smth.png`, `new post.png`, `plan.png`; PRD Ugandan voice |
| 1:30–2:00 | Create/retry idempotency; offline retry; pending/rejected state tests | Agent + human | No unreviewed item in public feed; retries cannot duplicate posts |

**Day 4 deliverables:** feed backend + UI, composer, moderation-state contract.

### Day 5 — Connections + gated chat (gate decision) · 2h
| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:25 | Confirm whether 1:1 chat is approved for the pilot. Recommendation: keep disabled contract/fixtures only; no stranger-DM path | Human | Explicit gate decision recorded |
| 0:25–1:00 | If approved: request/accept/reject, connection listing, idempotency, private Realtime channel auth, membership + block checks. If disabled: stub contract + disabled UI | Agent | Only accepted connections chat-eligible; non-members/blocked denied |
| 1:00–1:35 | UI: Mukwanos/Chats list, empty state, message bubbles, composer (or disabled/coming-soon state) | Agent | Matches `chats.png`/`empty chat.png`; no call/location/media controls |
| 1:35–2:00 | Block-while-chat test; unauthorized channel-join denied test | Agent + human | Access revoked immediately both sides |

**Day 5 deliverables:** gate record, connections/chat contract or disabled fixtures, Chats UI.

### Day 6 — Safety, privacy, settings, account deletion · 2h
| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:25 | Community standards, report categories, named child-safety point of contact, escalation owner | Human | Named person/process exists (not invented by agent) |
| 0:25–1:00 | Backend: reports, blocks, rate limits, moderator-only actions, audit trail; block affects Discover/feed/connections/chat | Agent | Reporter sees own status only; reported user cannot see reporter identity |
| 1:00–1:30 | UI: Safety Centre, report sheet, block confirmation, privacy toggles, settings, delete-account flow | Agent | Uses `safety system.png`, `settings for you.png`; no unsupported “24h reviewed” claim |
| 1:30–2:00 | Safety regression: report/block from post/profile/chat; content removal; notification payloads leak no sensitive data | Agent + human | Full safety path completable in-app |

**Day 6 deliverables:** safety backend + UI, privacy settings, deletion flow, named safety contact recorded.

### Day 7 — Hardening, QA, Play Store package · 2h
| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:30 | Rebuild DB from migrations; full test suite (DB/RLS/storage/Edge Functions incl. negative cross-user/anon); secrets audit | Agent | Clean rebuild; all denials asserted; no secrets in bundle/repo/logs |
| 0:30–1:00 | E2E flows: signup → profile → Discover → feed → report/block; Android QA small screen, slow/offline, reduced motion, screen reader, image failure | Agent + human | No gate bypass; no clipped actions; motion never the only success signal |
| 1:00–1:30 | Signed Android build (local SDK debug/release or free EAS); store listing draft: privacy policy, data safety, content rating, screenshots, feature graphic | Human + agent | AAB/APK builds; listing assets drafted; Internal Testing upload ready |
| 1:30–2:00 | Final acceptance report; known-issues + launch-blockers list; go/no-go for Internal Testing | Human | Sign-off recorded; public release remains blocked until legal/policy gates pass |

**Day 7 deliverables:** signed Android preview build, store listing package, acceptance report, launch-blocker list.

---

## 5. Paste-ready prompts for the AI agent

Copy each block exactly as written. Paste the **Master Prompt** once at the start of week one. At the start of each day’s 2-hour session, paste that day’s prompt. The agent must work on the current branch only, never switch branches, never commit/push unless asked, and must report exact test outputs.

### 5.1 Master Prompt — paste once at the start

```text
You are the senior engineer building ChapChap, an Android-first school-community pilot for Naalya Schools (campuses: Bweyogerere, Namugongo, Lugazi). Stack: Expo SDK 58 + React Native 0.88 + TypeScript + Expo Router + Supabase (Auth/Postgres/Storage/Realtime/Edge Functions). Work only in the existing repository on branch arena/488d9fcf-thechapchapapp. Do not switch branches, do not commit or push unless I explicitly ask.

Read-only preflight first: inspect `git status`, README.md, apps/mobile/package.json, apps/mobile/app.json, docs/, supabase/migrations/, supabase/tests/, and existing src/ code before editing. Verify the actual repo state rather than assuming.

Product context (preserve in every decision):
- ChapChap is a school community app for teens (13–19). Default build mode: teen-safe, NON-ROMANTIC community pilot.
- HARD OFF for minors: romantic swipe/like/match, Super Nkusiimye, attractiveness/popularity scores, public profile-visitor tracking, online-presence tracking, precise location sharing, stranger DMs, calls, public leaderboards.
- Person-card swipe visuals may exist only as synthetic-data-only design prototypes behind a server-side feature flag set to FALSE for real users. Discover uses campus groups, interests, and approved community content.
- Real-user chat is disabled by default until school, legal, and safeguarding review approves a staffed safety model.
- Never use real students’ photos, IDs, phone numbers, exact birthdates, guardian details, schedules, or locations in test data. Synthetic, non-identifiable seed data only.
- Never claim verification, encryption, moderation SLA, compliance, or store approval unless implemented and tested.

Research references (use as pattern guidance, do not copy code blindly, check license + Expo SDK 58 compatibility before adding any dependency):
- Sector platforms (social/community): mastodon/mastodon (author-owned posts, timelines, moderation), discourse/discourse (trust levels, flagging), flarum/flarum (tags, lightweight discussion), lemmynet/lemmy (communities, reactions, mod log), misskey-dev/misskey (notes/reactions), pixelfed/pixelfed (private media, signed access), humhub/humhub (spaces/hubs, activity stream), remark42/isso (comment moderation), friendica/friendica (contact groups, privacy aspects).
- UI/UX: shadcn-ui/ui (accessible copy-paste components, Tailwind tokens), tailwindlabs/tailwindcss (design tokens), radix-ui/primitives / tailwindlabs/headlessui (focus management, ARIA, keyboard navigation), mui/material-ui + ant-design/ant-design (state matrices: default/focus/disabled/error, empty/loading/skeleton), tamagui/tamagui (RN + web styled primitives), material-components/material-web (Material 3 color/motion for Android feel), lucide/lucide (icons), framer/motion (reduced-motion-aware animation), callstack/react-native-paper and shopify/restyle (RN accessibility/theme cross-checks only).

Security rules (non-negotiable):
- Every exposed table: deliberate grants, RLS, allow-and-deny tests. Default deny.
- Identity comes from the authenticated session. Never trust client-supplied user_id, campus, verified status, age, role, or moderation state.
- Keep DOB, phone, student/admission ID, guardian details, verification evidence out of public DTOs.
- Client may use only Supabase project URL + publishable key. NO service-role/secret key in mobile code, repo, logs, or screenshots.
- Private media storage + signed reads; private Realtime channels + membership checks.
- Reports, blocks, moderation actions, account deletion: server-authorized + audit trail.
- Idempotent writes, input validation, rate limits on abuse-prone endpoints, cursor pagination, explicit pending/approved/rejected states for UGC.

Working method: work in small vertical slices. Before each slice, state the plan and files to touch. After each slice, run relevant tests, fix failures, update docs/API_CONTRACTS.md, and report implemented vs gated/deferred. At end of each day report: (1) changed files, (2) migrations/functions, (3) tests run and exact results, (4) feature gates, (5) known risks/blockers, (6) next smallest safe task. If time is short, defer optional features — never RLS, safety, or testing.

If a setup blocker (Docker, Android SDK, Supabase credentials, Drive access) stops progress, cap troubleshooting at 45 minutes, switch to the documented free fallback (local fixture/offline adapter or Expo web preview), record the blocker, and continue. Do not fabricate credentials, test numbers, or design details I have not provided.
```

### 5.2 Day 1 Prompt — foundation, audience gate, tokens, route shell

```text
Day 1 of 7 (2 hours). ChapChap teen-safe school-community pilot. Implement only the foundation and contracts below.

Goal: record the audience/feature-gate decision, verify the repo runs, create design tokens and shared primitives, and build the five-tab route shell.

Read-only preflight: inspect git status, README.md, apps/mobile/package.json (Expo SDK 58, React Native 0.88, TypeScript), apps/mobile/app.json (package ug.chapchap.preview, blocked permissions already configured), docs/API_CONTRACTS.md if present, and existing src/ components. Confirm the app boots before adding features.

Research basis for this day: mastodon/mastodon (community scoping by instance → campus scoping), discourse/discourse (trust levels → feature gates), shadcn-ui/ui (accessible primitives), tailwindlabs/tailwindcss (token file), radix-ui/primitives (focus management/ARIA).

Steps (fixed 2-hour budget):
1. 0:00–0:20 — Write docs/ADR-001-audience-and-gates.md: chosen mode is teen-safe, non-romantic school-community pilot. List every feature OFF for minors (romantic swipe/like/match, Super Nkusiimye, attractiveness/popularity scores, public profile views, online tracking, precise location, stranger DMs, calls, leaderboards) and the feature-flag names that enforce them. Human sign-off required on this file.
2. 0:20–0:50 — Verify `npm ci` (or node_modules present), `npm run typecheck`, `npm run lint`, `npm test` all pass. Add `.env.example` with EXPO_PUBLIC_BACKEND_MODE=demo and Supabase URL/publishable-key placeholders only. Commit no secrets. Note the Drive design folder (ChapChapreq, 44 PNGs) as a reference inventory; if PNGs are inaccessible, stop and ask me to attach them — do not invent visual details.
3. 0:50–1:20 — Create the token file (src/lib/design-tokens.ts or Tailwind config) with ChapChap tokens: primary purple #7957FF, spacing scale, border-radius, type scale (Manrope display / Inter UI), campus/interest pill styles. Build shared primitives: Button, TextField, Toast, Skeleton, EmptyState, CampusPill, InterestChip, VerifiedBadge, ChapHeader. Every primitive must have focus, loading, disabled, error, and empty/offline states. VerifiedBadge shows only when the server confirms verification.
4. 1:20–2:00 — Build the five-tab Expo Router shell: Home, Discover, Mukwanos, Chats, My Space. Stable active tab (purple active state), 48dp minimum tap targets, accessibility labels, safe-area handling, no tab-state reset on switch. No dead buttons, no flattened screenshot backgrounds — real components only.

Acceptance: `npm run check` passes; ADR + gate list written; route shell matches nav settings.png and screen mpa.png; sensitive features are behind flags defaulting OFF; end-of-day report (changed files, tests and exact results, gates, risks, next task).

If any setup blocker lasts more than 45 minutes, fall back to the Expo web preview and record the blocker; continue with the token/component work offline.
```

### 5.3 Day 2 Prompt — auth, campus verification, consent, profile

```text
Day 2 of 7 (2 hours). ChapChap onboarding backend + UI. Teen-safe mode; no romantic features.

Goal: smallest safe onboarding backend — campuses, profiles, consent receipts, verification challenges — plus onboarding screens. Consent copy and data-boundary decisions are owned by the human; do not invent legal text.

Read-only preflight: read Day 1 end-of-day report, supabase/migrations/, docs/API_CONTRACTS.md, apps/mobile/src/auth/ and apps/mobile/app/auth/* if present. Design references: splash .png, sign in 1.png/2.png/3.png, compus selection.png, age verification.png, set up face.png, remaining join in screens.png, congrats.png.

Research basis: friendica/friendica (contact groups, privacy aspects), remark42/isso (simple moderation-adjacent account flows), shadcn-ui/ui (accessible form primitives), radix-ui/primitives (focus trapping in multi-step onboarding).

Steps:
1. 0:00–0:20 — Confirm with the human: exact signup states, consent text owner, school-verification mechanism, and what data is NOT retained (full DOB, student/admission number, guardian contact, phone must not land in public profiles). Record the data boundary in docs/API_CONTRACTS.md.
2. 0:20–1:00 — Backend: migrations for campuses, profiles, consent_receipts, verification_challenges. Campus and verified status are server-controlled; the verification function returns only verified/pending/rejected and never returns the roster or submitted ID. Write RLS for every table; tests for anon, own-user, and cross-user access. Client uses publishable key only — no service-role key anywhere in mobile code.
3. 1:00–1:40 — UI: welcome, auth method picker, phone/email choice, OTP entry, campus selection, age/consent gate, profile setup, interests, privacy defaults, completion screen. Follow the PNG references; accessible OTP input; retry/resend with error states; no production OTP bypass; no fake verification claims. Profile visibility defaults to restricted.
4. 1:40–2:00 — Run auth + RLS allow/deny tests: signed-out, own-user, other-user; invalid code; duplicate account; interrupted signup resumes. Report exact test results.

Acceptance: a user cannot self-verify, cannot change campus/age/role via profile update, cannot read another user’s private data; onboarding resumes after interruption; all DB/auth tests pass; no real student data in seed data.

Troubleshooting: if Supabase/local DB cannot start after 45 minutes, preserve migrations, run the app with the offline fixture adapter, record the failure, continue.
```

### 5.4 Day 3 Prompt — safe Discover backend and UI

```text
Day 3 of 7 (2 hours). ChapChap Discover — group/interest/campus-content discovery ONLY, never romantic matchmaking.

Goal: cursor-paginated, visibility-filtered Discover backend and the Discover UI. No attractiveness score, no gender/sexual-preference ranking, no exact location, no cross-age recommendation.

Read-only preflight: Day 2 report, supabase/migrations/, docs/API_CONTRACTS.md. Design references: discover.png, dicover app.png, discover them.png, brina .png, homee.png, screen.png, swipe left.png, swipe right.png, compass hub.png.

Research basis: lemmynet/lemmy (communities + filters), pixelfed/pixelfed (collections, signed media access), mastodon/mastodon (timeline + moderation exclusions), humhub/humhub (spaces/hubs, activity stream).

Steps:
1. 0:00–0:25 — Define the safe Discover DTO: allow-listed fields only (title, campus, interest tags, membership count, preview media with fallback, moderation status). Explicitly exclude DOB, phone, admission number, exact location, online status. Ranking rule: campus diversity and shared interests only — deterministic and explainable.
2. 0:25–1:00 — Backend: cursor-paginated discover function/query applying eligibility, visibility, suspension, block, and report rules BEFORE ranking. Tests for every excluded case (blocked user, suspended campus, out-of-policy content, signed-out client). Default deny.
3. 1:00–1:40 — UI: Discover header, campus/interest filters, group/content cards, deliberate image fallback (never a broken-image icon), empty state (“nothing here yet”), error state, offline retry. Use the PNG references as specifications, not backgrounds.
4. 1:40–2:00 — Add deliberate transitions and press feedback honoring Reduce Motion. Test paging, offline/retry, blocked-content exclusion, duplicate-request safety on Android. Confirm no live romantic action endpoint is reachable in teen mode.

Acceptance: stable duplicate-safe pagination; blocked/private/suspended content never leaks; no real-user romantic swipe/match reachable; API docs list fields and failure states; DB tests pass with exact results reported.
```

### 5.5 Day 4 Prompt — feed, composer, low-risk UGC

```text
Day 4 of 7 (2 hours). ChapChap Home feed — approved text and polls only in the pilot.

Goal: posts/polls/reactions backend with moderation states, cursor pagination, idempotent reactions, plus Home feed UI and composer.

Read-only preflight: Day 3 report, docs/API_CONTRACTS.md. Design references: home.png, new post.png, drop smth.png, plan.png, special cards.png, posting story.png (story/video/music/gated only).

Research basis: mastodon/mastodon (author-owned posts, timelines), discourse/discourse (moderation states pending/approved/rejected), misskey-dev/misskey (notes/reactions), pixelfed/pixelfed (private media + signed access).

Steps:
1. 0:00–0:20 — Lock first-week content types with the human: approved text + polls first; photo uploads ONLY if private storage + moderation are working. No live video, disappearing media, or unmoderated story replies this week.
2. 0:20–0:55 — Backend: posts, post_media, post_reactions, polls, poll_votes tables/functions with accepted-terms version, author ownership, pagination, explicit moderation states. Public feed reads return APPROVED rows only. Create actions start pending when review is required. Idempotent reactions/votes via idempotency keys.
3. 0:55–1:30 — UI: Home feed cards, campus filters, composer sheet, poll card, loading/empty/error/offline states. Copy follows the PRD’s Ugandan voice naturally (no forced slang in safety/legal copy).
4. 1:30–2:00 — Test create/read/reaction/poll, paging, pending/rejected state, offline retry. Confirm idempotency (retries cannot duplicate posts/reactions) and that unreviewed content never appears in the public feed.

Acceptance: unapproved content never in public feed; unauthorized media reads fail closed (private bucket, signed access); owner-only edit/delete enforced; all RLS/storage tests pass; exact results reported.
```

### 5.6 Day 5 Prompt — connections + gated chat (gate decision)

```text
Day 5 of 7 (2 hours). ChapChap connections and chat — GATED. First confirm with the human whether any 1:1 messaging is enabled in this teen pilot.

Goal: record the gate decision; if approved, build accepted-connections-only chat with private Realtime authorization; otherwise ship disabled contract/fixtures only. No stranger-DM path under any circumstance.

Read-only preflight: Day 4 report, docs/API_CONTRACTS.md, existing chat/ code if present. Design references: chats.png, empty chat.png, active chat.png.

Research basis: misskey-dev/misskey (real-time conversation feel), discourse/discourse (trust-based access), mastodon/mastodon (block propagation across the graph).

Steps:
1. 0:00–0:25 — Human decision: enable or disable real-user chat in the pilot. Recommendation: DISABLED contract/fixtures only this week; keep Mukwanos as accepted-connections list UI. Record the decision as a feature flag defaulting OFF.
2. 0:25–1:00 — If enabled: connection request/accept/reject with idempotency, block checks, server authorization; conversations require membership + accepted connection + no block. Private Realtime channels with RLS membership checks. Rate limits, message length validation, pagination. Test: blocked/non-member/signed-out client cannot read, subscribe, or send.
3. 1:00–1:35 — UI: Mukwanos/Chats list, empty state, message bubbles, composer, send-failed/retry state. If disabled: clean disabled/coming-soon state with explanation. No call icon, location sharing, voice notes, or disappearing media. No “end-to-end encrypted” claim unless a real reviewed E2E protocol exists.
4. 1:35–2:00 — Test connection removal/block while a conversation is open; reconnect retry does not duplicate messages; no message content or phone numbers in logs.

Acceptance: all unauthorized joins/writes denied; blocking revokes future access immediately both sides; no message body/PII in logs; DB/Realtime tests pass.
```

### 5.7 Day 6 Prompt — safety, moderation, privacy, deletion

```text
Day 6 of 7 (2 hours). ChapChap safety system — reports, blocks, moderation operations, privacy, account deletion. Not just a report button.

Goal: minimum operational safety system with a named human safety contact, plus Safety Centre and settings UI.

Read-only preflight: Day 5 report, docs/API_CONTRACTS.md. Design references: safety system.png, settings for you.png, your space.png, profile views.png, badge screen.png, what s new.png, notify me.png.

Research basis: discourse/discourse (flagging + moderator queue), mastodon/mastodon (report/block + moderation log), friendica/friendica (privacy aspects, visibility groups).

Steps:
1. 0:00–0:25 — With the human: community standards, prohibited content, report categories, safety point of contact (a REAL named person/process — do not invent), escalation procedure, and evidence-handling rule. Record as a release prerequisite.
2. 0:25–1:00 — Backend: reports, blocks, moderator_roles, moderation_actions, audit records, rate limits. Reporter sees only their own report status; reported user cannot see reporter identity or evidence; only the server-authorized moderator role changes moderation status. A block removes access in Discover, feed, connections, and chat queries — backend-enforced, not UI-hidden.
3. 1:00–1:30 — UI: Safety Centre, report sheet (“also block” option), block confirmation, privacy toggles, notification preferences, profile visibility, account deletion flow with confirmation and clear outcome. No public visitor logs, no “Hot Profile,” no leaderboards, no misleading “reviewed within 24 hours” copy unless operations can meet it.
4. 1:30–2:00 — Safety regression: report + block from post/profile/chat; content removal; account restriction; notification payloads reveal no sensitive details. All safety/RLS tests pass.

Acceptance: report/block works from each supported object; moderator-only actions tested; blocked content inaccessible everywhere; deletion behavior + retained safety evidence documented; no unsupported safety claims in UI.
```

### 5.8 Day 7 Prompt — hardening, QA, Play Store package

```text
Day 7 of 7 (2 hours). ChapChap hardening + QA + Play Store release package. NO new features.

Goal: rebuild from migrations, run the full test suite, audit secrets, QA on Android, build a signed Android preview, draft the Play Store listing package, and sign off acceptance.

Read-only preflight: Day 6 report, all migrations, apps/mobile/eas.json, apps/mobile/android/ (absent in repo — must be generated locally or via EAS), docs/API_CONTRACTS.md.

Research basis: all sector repos (security/moderation patterns) + shadcn-ui/ui and mui/material-ui (visual QA state matrices), radix-ui/primitives (accessibility QA).

Steps:
1. 0:00–0:30 — Rebuild the staging database from migrations; run full database/RLS/storage/Edge Function suite including negative cross-user and anonymous tests. Audit the mobile bundle and repo for secrets, public buckets, unguarded Realtime topics, unsafe profile fields, unbounded queries, missing rate limits, production use of test OTPs. Fix failures before declaring anything done.
2. 0:30–1:00 — End-to-end: signup/verification/consent → profile → safe Discover → approved feed → report/block (chat only if the policy gate is open). Android QA: small and standard viewports, slow/offline network, image failures, keyboard, safe areas, screen reader, Reduce Motion. No clipped primary actions, unreadable text, lost drafts, or motion-only feedback.
3. 1:00–1:30 — Produce a signed Android build (local Android SDK debug/release APK/AAB, or free EAS build — no paid cloud build). Draft Play Store listing: privacy policy link, Data Safety section (no location/camera/contacts/microphone/phone permissions — they are blocked in app.json), content-rating answers, target audience (13+, teen-safe, not child-directed), screenshots, feature graphic, app icon (existing assets). Prepare Internal Testing upload.
4. 1:30–2:00 — Write the end-of-week acceptance report: changed files, migrations/functions, test commands + exact results, feature gates, known issues, launch blockers, and an explicit go/no-go for Internal Testing. Public Production release remains blocked until Ugandan counsel + store-policy review pass.

Deliverables: docs/API_CONTRACTS.md up to date, migration/setup instructions, test results, synthetic sample accounts, gate list, signed preview build, store-listing draft, acceptance report.
```

---

## 6. Play Store readiness track (what gets built in week 1 vs what follows)

| Item | Week 1 status | Owner | Notes |
|---|---|---|---|
| Signed Android build (APK/AAB) | Built | Agent + human | Local SDK or free EAS; package id `ug.chapchap.preview` for preview; decide production package id (`ug.chapchap`) with human before store upload |
| App signing / Play App Signing | Prepared | Human | Enroll via Google Play Console (free); keep upload key secure |
| Privacy policy | Drafted | Human | Must cover school data, children’s data (Uganda DPOA 2019), consent, retention, hosting location |
| Data Safety section | Drafted | Human | No location/camera/contacts/mic/phone permissions collected (blocked in app.json); declare only what the app actually collects |
| Content rating | Drafted | Human | Teen audience; not “designed for children” unless the school and counsel confirm |
| Target audience & age | Documented | Human | 13+; no dating/matchmaking for minors (Google Play policy: dating apps must block minors) |
| In-app reporting + support | Built | Agent | Report/block available at point of use (Day 6) |
| Store listing assets (icon, feature graphic, screenshots) | Drafted | Human | Use existing icon.png / android-icon-*.png / splash-icon.png; screenshots from the built preview |
| Internal Testing upload | Ready | Human | Upload the signed build; add testers; gather feedback before any Closed/Production track |
| Public Production release | BLOCKED | Human | Requires Ugandan counsel review + store-policy review + staffed moderation + real SMS/email verification path |

Zero-cost path: local Android SDK + JDK + Gradle debug/release build costs nothing. EAS free tier can preview-build; avoid auto-converting trials and never enter a card.

---

## 7. Human look & feel standard (“perfection” within 14 hours)

Perfection for this week = rigorous within scope, not overclaimed. The app must look human, not corporate:

- **Voice:** Ugandan English as in the PRD (“chap chap,” warm, direct). Use the PRD slang dictionary in Discover, empty states, and confirmations; NEVER force slang into privacy, consent, legal, or safety copy.
- **Imperfection over polish theatre:** hand-crafted component feel, real typography that scales, deliberate fallbacks for missing media, no flattened screenshot backgrounds, no generic stock imagery.
- **Tokens:** primary purple `#7957FF`; darker Discover/onboarding surfaces vs lighter feed/profile surfaces; consistent spacing, type, campus labels, focus/disabled/error states across both modes.
- **Accessibility:** 48dp minimum tap targets, safe areas, text scaling, screen-reader labels on every interactive element, keyboard handling (resize mode), Reduce Motion honored everywhere; animation never the only success signal.
- **States:** every screen has loading, empty, error, offline, disabled, and permission-denied states — no blank screens, no dead buttons, no broken-image icons.
- **Honesty:** no unverified “verified” badge, no “encrypted” claim without a real protocol, no “reviewed within 24 hours” without staffed operations, no real student data anywhere.

---

## 8. End-of-week acceptance checklist

Engineering
- [ ] App starts from a clean checkout; setup documented; `.env` and real credentials not committed
- [ ] Migrations build a fresh staging database reproducibly
- [ ] Every exposed table/storage path has deliberate grants/policies + allow-and-deny tests
- [ ] Client uses only the publishable key; no service-role key in bundle/repo/logs/screenshots
- [ ] Pagination on discover/feed; writes validated + idempotent; retry/offline states explicit
- [ ] Chat unavailable unless the policy gate is open; then accepted connections only
- [ ] Every screen: loading/empty/error/offline/disabled states; no dead buttons or broken images
- [ ] Android smoke test passes on small and standard screens

Safety and privacy
- [ ] Audience gate recorded (teen-safe, non-romantic); no mixed teen-dating behavior enabled
- [ ] Documented legal/privacy review path for children’s data, consent, school verification, retention, hosting (Uganda DPOA 2019)
- [ ] Terms accepted before UGC; report/block at point of use
- [ ] Named child-safety contact + escalation process recorded before external users
- [ ] No real student photo/ID/DOB/phone/timetable/location in seed data
- [ ] No unsupported “verified/safe/encrypted/24h” claims
- [ ] Account deletion + safety-evidence retention documented

Visual QA
- [ ] Screens built from real components + tokens, not flattened screenshots
- [ ] `#7957FF` purple + campus/interest tokens + Manrope/Inter typography per specs; contrast readable
- [ ] Motion only where allowed; Reduce Motion works
- [ ] Tap targets, keyboard, safe areas, small screens, text scaling, screen-reader labels checked
- [ ] Ugandan voice natural in Discover, empty states, confirmations

Store readiness
- [ ] Signed Android build produced; Internal Testing upload prepared
- [ ] Privacy policy, Data Safety draft, content-rating draft, screenshots, feature graphic ready
- [ ] Launch-blocker list signed off; public release gated on legal/policy review

---

## 9. Deferred after the one-week MVP

Production-grade age assurance; 18+ dating track; romantic swipe/matching for teens; Super Nkusiimye; open/stranger messaging; voice/video calls and voice notes; stories/disappearing media; live video; music streaming/licensing; auto media moderation at scale; recommendation ML; public profile-visitor analytics; “Hot Profile”/leaderboards; event/meetup coordination; production push notifications; full iOS release; complete staff moderation console without an operator.

Plan the next phase from measured pilot feedback, a privacy/threat review, and real moderation capacity — not from adding every mockup.

---

## 10. Implementation status (this session)

Day 2 server-authoritative membership and consent boundary, plus Discover authorization tests, are implemented:

| Artifact | Path | Status |
|----------|------|--------|
| School verification Edge Function | `supabase/functions/verify-school-membership/index.ts` | Added |
| Verification challenges + campuses migration | `supabase/migrations/20261201000100_day2_school_verification_challenges.sql` | Added |
| Consent authorization test | `supabase/tests/database/day2_consent_authorization.test.sql` | Added |
| Client consent boundary library | `apps/mobile/src/lib/consent.ts` | Added |
| Human sign-off document | `docs/HUMAN_SIGNOFF_DAY2_DISCOVERY_AUTH.md` | Completed (provisional — pending counsel) |

Already present and verified in the repo:
- `save_my_onboarding_step` / `get_my_onboarding_state` security-definer RPCs (server-enforced consent + campus)
- `discover_community` filtered discovery RPC
- `private.product_feature_gates` (dating/swipe/match disabled for teen mode)
- RLS on profiles, interest_groups, group_memberships, user_blocks, campuses
- Day 7+ discovery authorization tests (`day7_discovery_authorization.test.sql`)

**Human sign-off:** `docs/HUMAN_SIGNOFF_DAY2_DISCOVERY_AUTH.md` contains the completed sign-off for all four Day 2 questions (ordered signup states, consent owner/text/version/withdrawal, school verification process, sensitive fields retention). It is marked provisional pending Ugandan legal counsel review before any real student data is collected.

## 11. Research links (re-verify live before publishing externally)

- Google Play Child Safety Standards: https://support.google.com/googleplay/android-developer/answer/14747720?hl=en
- Google Play dating/minors policy: https://support.google.com/googleplay/android-developer/answer/17190352
- Apple App Review Guideline 1.2 (UGC): https://developer.apple.com/app-store/review/guidelines/
- Uganda Data Protection and Privacy Act, 2019: https://ulii.org/akn/ug/act/2019/9/eng@2019-05-03/source
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase API keys: https://supabase.com/docs/guides/getting-started/api-keys
- Supabase Realtime authorization: https://supabase.com/docs/guides/realtime/authorization
- Supabase phone sign-in: https://supabase.com/docs/guides/auth/phone-login
- Supabase Expo quickstart: https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native
- Expo animation/Reanimated: https://docs.expo.dev/develop/user-interface/animation/

Star figures researched 30 Nov – 1 Dec 2026 via api.github.com; ≈ entries were rate-limited at lookup time — re-verify at https://api.github.com/repos/<owner>/<repo> before citing. Repos are pattern references only; do not clone them into ChapChap.
