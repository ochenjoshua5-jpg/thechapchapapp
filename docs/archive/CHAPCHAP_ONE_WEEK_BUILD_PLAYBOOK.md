# ChapChap — 7-Day Build Playbook (35 Focused Hours)

**Audience:** founder + backend-first coding agent + whoever is implementing the mobile UI

**Timebox:** 7 consecutive days × 5 hours = **35 hours maximum**

**Product input:** ChapChap PRD v3 and the 44 PNG design references in [Google Drive · ChapChapreq](https://drive.google.com/drive/folders/1b8UzRPZeeiBfIB9gjtbP5nZb76xfzhpz)

**Research checked:** 29 November 2026
**Repository starting point:** this checkout contains only a short README; there is not yet an app scaffold to preserve.

---

## 1. The honest target for one week

Thirty-five hours is enough for a **secure, testable staging MVP / pilot prototype** if the scope is controlled. It is not enough to deliver every screen and feature in the PRD as a production-ready, store-approved app with complete moderation operations. Do not promise “perfect” or “production ready” at the end of the week.

The plan deliberately puts the most time into the high-risk foundations: age/identity gates, authorization, the Discover experience, user safety, and end-to-end testing. It treats the PNGs as detailed design references—not as evidence that the workflows, privacy rules, or backend already exist.

### Stop-and-decide product gate — before enabling real users

The PRD describes an app for **13–19-year-olds** whose core loop includes dating-style person discovery, romantic likes, mutual matches, and chat. Google Play’s current policy says apps whose core functionality is matchmaking or dating must block minors; its social/dating apps must also meet its Child Safety Standards. That is a material conflict with a 13–19 teen dating audience, not a small implementation detail. See the [Google Play policy](https://support.google.com/googleplay/android-developer/answer/17190352) and its [Child Safety Standards](https://support.google.com/googleplay/android-developer/answer/14747720?hl=en).

Apple’s UGC rules require filtering, reporting, timely response, and blocking; they also call out apps used primarily for objectifying real people (for example, “hot-or-not” voting) as not appropriate for the App Store. Review [App Review Guideline 1.2](https://developer.apple.com/app-store/review/guidelines/).

Uganda’s Data Protection and Privacy Act includes a specific rule for personal data relating to children, including prior parent/guardian consent (subject to the law’s stated exceptions). The product owner should have Ugandan counsel determine how the rule applies to this product, which ages it covers, and what consent, school approval, retention, and cross-border hosting controls are needed before collecting real student data. See the [Act, especially sections 3, 8, 12–14](https://ulii.org/akn/ug/act/2019/9/eng@2019-05-03/source). This playbook is engineering guidance, not legal advice.

**Default assumption for this one-week plan:** build a **teen-safe, non-romantic school community pilot**. In that mode:

- Do **not** enable romantic swipe/like/match, Super Nkusiimye, “Hot Profile” scoring, public profile-visitor tracking, online-presence tracking, stranger DMs, calls, location sharing, or public popularity leaderboards.
- Make Discover group-/interest-/campus-content-first for the teen mode. Keep the photo-card swipe flow as a **synthetic-data-only design prototype** behind a server-side feature gate until the audience and store-policy path are approved.
- Do not expose exact date of birth, student/admission number, phone number, timetable, precise location, or sensitive profile details to other students. Prefer the minimum profile data needed for a school community experience.
- If a 1:1 chat is enabled later, require an explicitly accepted connection, apply age/school rules on the server, and make report/block available from every relevant surface. Otherwise leave Chat as a safe disabled/coming-soon state in the pilot.
- Use fictional seed accounts and non-identifiable sample media in staging. Do not upload actual students’ photos or school records to a test project.

**Alternative path:** if the product owner intends to keep dating/matchmaking as the core feature, re-scope it as a separate **18+ only** product, implement the currently required age-blocking approach, and obtain local legal and store-policy review before enabling those features. Do not make a mixed 13–19 dating mode and rely on a client-side birthdate field or a renamed button.

---

## 2. Agent/human split and build strategy

The request says the coding agent is primarily a backend agent, while the screens also need to be animated. Keep those responsibilities explicit:

- **Backend agent: 21 hours across the week.** Own Supabase migrations, schema, Edge Functions/RPCs, authorization, storage policies, moderation workflows, test data, RLS tests, and API/client contracts.
- **UI implementer (you or a separate mobile agent): 13 hours across the week.** Own Expo/React Native routes, screen composition from the PNGs, responsive layout, Reanimated gestures, accessibility, and backend integration.
- **Shared decisions/reviews: 1 hour.** Audience/policy gate, threat review, and final acceptance.

If there is truly no UI implementer, the backend agent cannot also deliver a fully animated mobile app in the same 35 hours. The prompts below are intentionally backend-first; use the UI checklist in the daily schedule as the parallel implementation lane.

### Recommended technical baseline

The repository is blank, so the suggested starting point is **Expo + React Native + TypeScript** for Android-first development with an iOS path, plus **Supabase Auth, Postgres, Storage, Realtime, and Edge Functions**. Supabase publishes an Expo React Native quickstart; follow it rather than inventing session handling ([Supabase Expo quickstart](https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native)). Use Expo’s supported Reanimated/gesture stack for the card and sheet motion; Expo documents Reanimated as its advanced animation path ([Expo animation guide](https://docs.expo.dev/develop/user-interface/animation/)). Pin the SDK/dependency versions created by the scaffold and avoid major upgrades during the week.

If a future implementation already has a chosen stack, keep it and translate the interfaces below instead of replacing it. Keep all schema changes in migrations. Do not make unreproducible dashboard-only schema edits.

### Suggested repository layout

```text
app/                         Expo Router routes and layouts
src/components/               Shared UI primitives
src/features/auth/            Signup, verification, consent
src/features/discover/         Safe discovery UI + client contracts
src/features/connections/      Accepted connections
src/features/chat/             Gated messaging UI
src/features/feed/             Feed, post composer, polls
src/features/safety/           Report, block, safety centre
src/features/profile/          My Space, privacy, account actions
src/lib/supabase.ts            Client init (publishable key only)
supabase/migrations/           Versioned SQL migrations
supabase/functions/            Server-validated operations
supabase/tests/                Database/RLS allow-and-deny tests
docs/API_CONTRACTS.md          Mobile ↔ backend contract
```

---

## 3. Design-reference audit: use the actual PNGs

I reviewed the **44 files** in the Drive folder. The folder itself is the source of truth for visual comparison. If the coding agent cannot access the private Drive folder, attach/export the relevant PNGs into its working context first; a URL alone does not grant access. Do not ask it to invent missing details or use real students’ photos as test content.

| Reference group | Exact filenames | What to carry into the build |
|---|---|---|
| Brand, tokens, reusable UI | `icon.png`, `screen sample.png`, `components.png`, `nav settings.png`, `cards library.png`, `empty slot fix.png`, `feedback system.png` | ChapChap logo; plum/purple palette; Manrope display + Inter UI typography shown in the specimens; campus/interest pills; buttons, toasts, skeletons, empty states, and the five-tab navigation. Keep the documented 360dp baseline, 64dp navigation height, 48dp minimum tap targets, Discover card radius, and Feed card radius as responsive design references—not fixed device dimensions. The explicit primary purple is `#7957FF`; do not guess unspecified colors when the Figma/source token is available. |
| Signup and onboarding | `splash .png`, `sign in 1.png`, `sign in 2.png`, `sign in 3.png`, `compus selection.png`, `age verification.png`, `set up face.png`, `remaining join in screens.png`, `congrats.png` | Welcome, phone/email choice, +256 phone entry, OTP, campus verification, age step, profile setup, interests/music, privacy choices, and completion. Add a consent/legal checkpoint not present in the mock flow. Never store or display a school ID or birthdate in a public profile. |
| Discover and profiles | `discover.png`, `dicover app.png`, `discover them.png`, `brina .png`, `homee.png`, `screen.png`, `swipe left.png`, `swipe right.png` | Immersive Discover header, full-bleed card, campus/interest tags, full profile, and left/right motion reference. The images contain ages, school levels, Super Nkusiimye, “active now,” and romantic actions; keep these out of teen production mode unless the product has passed the age/policy gate. Some reference images show a missing photo asset; implement a deliberate fallback, never a broken-image icon. |
| Home and community | `home.png`, `new post.png`, `drop smth.png`, `posting story.png`, `plan.png`, `compass hub.png`, `highligts.png`, `notify me.png`, `special cards.png`, `what s new.png` | Home feed, post composer, poll/daily-question cards, campus hub/groups, weekly highlights, announcements, and in-app notifications. For the first live pilot, start with moderated text/polls; make photo/video/story/music attachment routes gated until the moderation and storage pipeline is staffed and tested. Remove “Hot Profile,” activity rankings, profile-view counts, and open-ended meetup prompts from teen mode. |
| Messaging | `chats.png`, `empty chat.png`, `active chat.png` | Inbox rows, empty state, active conversation, reactions, typing state, and composer. The call icon, voice-note/photo sharing, event/meetup card, and “encrypted” claim require separate safety/security work; do not ship them as decorative promises. |
| My Space, privacy, badges | `my space .png`, `your space.png`, `profile views.png`, `settings for you.png`, `badge screen.png` | Profile overview/edit, privacy controls, account deletion, settings, badges, and profile visitors. Disable public visitor logs, “ghost peeking,” popularity/view counters, and “Hot Profile” scoring for the teen pilot. |
| Safety and route map | `safety system.png`, `screen mpa.png` | Safety Centre, report reasons, “also block,” the route inventory, and the intended five-tab structure. The safety mock promises review within 24 hours; keep that promise only if a staffed team can meet it. |

### Visual and motion rules for the UI implementer

1. Keep the **five-tab IA** from the references: Home, Discover, Mukwanos, Chats, My Space. Preserve the active purple state and clear badge semantics. Do not let an unread badge reveal sensitive content.
2. Use shared tokens for the intentionally darker Discover/onboarding surfaces and lighter feed/profile surfaces. These may be distinct modes, but spacing, type, campus labels, focus/disabled/error states, and semantic colors must remain consistent.
3. Build real components, not screen-sized image backgrounds. The PNGs are specifications; text must remain readable, scalable, localized, and screen-reader accessible.
4. Animate only meaningful interactions: card/section transition, open/close sheet, post submission, accepted-connection confirmation, and small tab feedback. Use Reanimated/gesture handling, honor Reduce Motion, and never make animation the only signal that an action succeeded.
5. Use server-confirmed results for connection/post state. If optimistic motion is used, roll it back or show a retry affordance when the backend rejects or the device is offline. Use idempotent request IDs so a retry cannot create duplicate likes, posts, or requests.
6. Implement every screen’s loading, empty, error, offline, disabled, and permission-denied states. The illustration sheet says not to leave blank screens; keep that rule.
7. Match the supplied Ugandan copy with restraint. Use the slang dictionary in the PRD; do not force slang into privacy, consent, legal, or safety copy.

---

## 4. Component-by-component implementation order

### A. Mobile components

| Order | Component/route | Reference | Minimum behavior and states |
|---|---|---|---|
| 1 | `AppShell`, safe-area layout, `BottomNav` | `nav settings.png`, `screen mpa.png` | Five routes, stable back behavior, correct active tab, unread counts, accessibility labels, 48dp targets, safe-area handling, no tab state reset on each switch. |
| 2 | `ChapHeader`, `CampusPill`, `VerifiedBadge`, `InterestChip`, `Button`, `TextField`, `Toast`, `Skeleton` | `components.png`, `screen sample.png`, `feedback system.png` | Tokenized, typed components with focus, loading, disabled, error, empty/offline and reduced-motion states. Verification badge only when the server confirms it. |
| 3 | `WelcomeFlow`, `AuthMethodPicker`, `PhoneOrEmailForm`, `OtpEntry`, `CampusVerify`, `Age/ConsentGate` | `splash .png`, `sign in*.png`, `compus selection.png`, `age verification.png` | Real auth, retry/resend limits, accessible OTP input, safe age/consent state, and server-side school verification. No sample code or bypass in production. |
| 4 | `ProfileSetup`, `InterestPicker`, `PrivacySetup`, `WelcomeComplete` | `set up face.png`, `remaining join in screens.png`, `congrats.png` | Save/resume, field validation, photo permission only when needed, profile visibility defaults to restricted, and clear consent withdrawal/account deletion route. |
| 5 | `CommunityDiscover`, `CampusGroupCard` (teen-safe mode), optional `DemoProfileCard` (synthetic data only) | `discover.png`, `dicover app.png`, `discover them.png`, `brina .png`, `homee.png`, `screen.png`, `swipe left/right.png`, `compass hub.png` | Discover groups/interests/campus content in the teen pilot. Keep the animated person-card flow behind a hard feature gate; do not call a romantic action endpoint for a minor. Handle no results, filters, paging, image failure, block/report, and network retry. |
| 6 | `FeedList`, `FeedPostCard`, `PollCard`, `DailyQuestionCard`, `PostComposerSheet` | `home.png`, `new post.png`, `drop smth.png`, `plan.png`, `special cards.png` | Cursor pagination, only approved content, idempotent reactions/votes, composer validation, pending/rejected states, and report/block menus. Initially gate video, stories, music, voice, and public free-text replies if there is no moderation coverage. |
| 7 | `ConnectionList`, `ChatListRow`, `MessageBubble`, `ChatComposer` | `chats.png`, `empty chat.png`, `active chat.png` | If enabled, only explicitly accepted connections; private conversation; send/failed/retrying/seen states; block closes access on both sides. No public phone/call/location features. |
| 8 | `SafetyCentre`, `ReportSheet`, `BlockConfirmation`, `Settings`, `DeleteAccount` | `safety system.png`, `settings for you.png`, `your space.png` | Report a student/content item, optional block, privacy toggles, contact/safeguarding info, deletion confirmation, and a clear outcome. Do not display “report reviewed within 24h” unless operations can meet it. |
| 9 | `ProfileOverview`, `InAppNotifications`, badges | `my space .png`, `what s new.png`, `notify me.png`, `badge screen.png`, `profile views.png` | Keep profile controls and notifications; use non-competitive, private achievements only. Disable visitor tracking, public rankings, and popularity scores in teen mode. |

### B. Backend components and minimum data model

Use a **small, explicit schema**; do not create every PRD feature table just because it appears in a mockup. Names below are illustrative and can be adjusted before the first migration.

| Domain | Candidate tables/functions | Required boundary |
|---|---|---|
| Identity/school | `campuses`, `profiles`, `verification_challenges`, `consent_receipts` | Campus and verified status are server-controlled. Never expose phone, full DOB, school/admission number, guardian contact, or verification evidence through a public profile query. Keep only the minimum verification proof needed. |
| Interests/discovery | `interests`, `profile_interests`, `interest_groups`, `group_memberships`, `discover_groups(cursor, campus_filter)` | Filter visibility and blocked users before ranking. For teen mode, rank groups/community content—not romantic compatibility or attractiveness. Return a safe, allow-listed DTO, not `SELECT *`. |
| Connections (if enabled) | `connection_requests`, `connections`, `blocks` | Explicit consent on both sides; idempotent requests; no self-requests; accepted status is required before direct chat. A block must remove access in backend queries, not just hide a button. |
| UGC/feed | `posts`, `post_media`, `post_reactions`, `comments`, `polls`, `poll_votes` | Terms accepted before UGC. Use `pending`, `approved`, `rejected`, `removed` moderation states. Public feed reads return approved rows only. Use private media storage and signed access; do not publish raw upload paths. |
| Chat (gated) | `conversations`, `conversation_members`, `messages` | Read/write requires current membership, an allowed connection state, and no block. Use private Realtime channels with authorization policies. Never expose a channel where any authenticated user can subscribe. |
| Safety/operations | `reports`, `moderation_actions`, `moderator_roles`, `notification_events` | Reporter sees only their own report status; reported user cannot read the report; moderator access is server-authorized and audited. Do not put moderation privileges in a user-editable profile field. |

**Core API contract to document before wiring screens:**

- `get_session_profile()` — safe current-user view and onboarding state.
- `verify_school_membership(code_or_claim)` — server-only validation; response is verified/pending/rejected without returning the underlying roster or ID.
- `update_my_profile(allow_listed_fields)` — only fields owned by the caller.
- `discover_groups(cursor, campus_filter)` — teen-safe, visibility-filtered, cursor-paginated results.
- `get_feed(cursor, campus_filter)` / `create_post(...)` / `react_to_post(...)` — approved reads, pending writes, idempotent reactions.
- `create_report(subject_type, subject_id, reason, details?)` / `block_user(target_id)` — authenticated, rate-limited, auditable.
- Optional after approval: `request_connection(target_id)` / `accept_connection(request_id)` / `get_connections()` / `start_conversation(connection_id)` / `send_message(conversation_id, body)`.
- `delete_my_account()` — server-owned cleanup with a documented retention exception for safety evidence if counsel approves it.

All tables in an exposed schema need deliberate grants and RLS. Supabase’s current guide explicitly recommends RLS on every exposed table, per-operation policies, and tests for allowed and denied access ([RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security)). A publishable key may be in the mobile client only when policies are correct; the secret/service-role key bypasses RLS and belongs only in trusted server functions ([API key guidance](https://supabase.com/docs/guides/getting-started/api-keys)). For chat, authorize private Realtime channels through RLS ([Realtime authorization](https://supabase.com/docs/guides/realtime/authorization)).

---

## 5. The 7-day timetable (5 hours every day)

Every day is capped at **5 hours**. If a required security or acceptance check fails, defer an optional feature—do not borrow time by skipping RLS, safety, or tests. The backend agent gets about 21 hours; the UI lane gets about 13 hours; one hour is shared review.

### Day 1 — Foundation, policy gate, design tokens, and contracts · 5h

| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:30 | Choose teen-safe community mode or pause for a separate 18+ dating re-spec; record the decision and the feature gates. | Shared | An ADR in `docs/` states what is deliberately off and what is permitted in the pilot. |
| 0:30–1:30 | Inspect repository + design folder; scaffold Expo/TypeScript if needed; set lint/test scripts and `.env.example`. | UI + backend | App runs locally; no secrets are committed; Drive asset inventory is noted. |
| 1:30–2:30 | Backend: Supabase staging project/client setup, migration conventions, API contract, role model, initial threat assumptions. | Backend | `docs/API_CONTRACTS.md`, migration baseline, and environment variable names exist. |
| 2:30–4:00 | UI: tokens, typography, shared primitives, safe-area route shell, five-tab navigation. | UI | Home/Discover/Mukwanos/Chats/My Space shell matches `nav settings.png` and `components.png`. |
| 4:00–5:00 | Android smoke run, verify loading/error/empty primitives, review that sensitive features are gated. | Shared | App boots on an Android emulator/device; acceptance notes and blockers are recorded. |

**Day 1 deliverables:** architecture decision, feature-gate list, route skeleton, token file, Supabase client using only URL + publishable key, and the first written API contract. No production secrets or real student data.

### Day 2 — Auth, campus verification, consent, and profile setup · 5h

| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:30 | Agree exact signup states, consent text owner, school-verification mechanism, and what data is not retained. | Shared | No ambiguous “we’ll verify you later” state without an owner and operational process. |
| 0:30–2:15 | Build `profiles`, `campuses`, `verification_challenges`, `consent_receipts`; write RLS and verification function. | Backend | User can read/update only their allowed fields; campus/verified status cannot be self-assigned. |
| 2:15–3:45 | Implement welcome, phone/email choice, phone/OTP or email flow, retry/resend/error states. | UI | Screens follow `splash .png` and `sign in 1–3.png`; no fake production OTP. |
| 3:45–4:30 | Implement campus + age/consent + profile setup/interests/privacy step integration. | UI + backend | The flow saves/resumes and does not expose DOB/student ID publicly. |
| 4:30–5:00 | Run auth and RLS allow/deny tests; check invalid code, duplicate account, and interrupted signup. | Backend | Tests pass for signed-out, own-user, and other-user access. |

**Provider note:** the phone screen needs an SMS provider, not just an OTP field. Supabase phone login requires a configured provider; its docs list providers and describe test numbers for development ([phone sign-in](https://supabase.com/docs/guides/auth/phone-login)). Confirm Uganda delivery, sender setup, cost, and abuse limits before production. Until then use test numbers only in staging or the approved school email/access-code path.

### Day 3 — Discover, ranking/filter contract, and signature motion · 5h

| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:45 | Decide safe Discover output for the selected product mode; write the allowed DTO and visibility rules. | Backend | No romantic ranking, exact location, exact DOB, or unverified profile in teen mode. |
| 0:45–2:30 | Implement paginated `discover_groups`/approved community discovery; exclude hidden, blocked, suspended, and out-of-campus-policy data before ranking. | Backend | Deterministic ranking; cursor pagination; tests for exclusion rules. |
| 2:30–3:45 | Build the Discover header, campus/interest filters, group/content cards, profile fallback, and empty/error states. | UI | Uses `discover.png`, `compass hub.png`, and the component system; no broken image or blank state. |
| 3:45–4:30 | Add deliberate transitions, press feedback, and a disabled synthetic profile-card demo only if the product owner needs design validation. | UI | Reduce Motion works; gestures cannot trigger a live romantic backend action. |
| 4:30–5:00 | Test paging, offline/retry, blocked content, and duplicate requests on Android. | Shared | No duplicate items/actions and no hidden profile leaks. |

**Discover polish priority:** this remains the visual hero. Use the reference card crop, hierarchy, shared-interest cue, and stacked depth only in the approved mode. If teen production mode excludes person-swiping, reuse the visual language for interest groups and campus moments rather than silently shipping the dating mechanic.

### Day 4 — Accepted connections and gated chat · 5h

| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:45 | Confirm whether any 1:1 messaging is enabled in the teen pilot. If not approved, keep the backend interface/test fixtures but disable delivery. | Shared | Feature gate and policy decision are explicit; no stranger-DM path exists. |
| 0:45–2:00 | If approved, implement request/accept/reject and connection listing with idempotency, block checks, and server authorization. | Backend | Only accepted connections become chat-eligible; retries do not duplicate requests. |
| 2:00–3:30 | Implement conversations/messages, membership rules, private channel authorization, and basic rate limits. | Backend | Non-members, blocked users, and signed-out clients cannot read/write messages. |
| 3:30–4:30 | Build Mukwanos/Chats list, empty state, message bubbles, composer, send-failed/retry state. | UI | Uses `chats.png`, `empty chat.png`, and `active chat.png`; no call/location/media controls in MVP. |
| 4:30–5:00 | Test connection removal/block while a conversation is open, reconnect, and unauthorized channel joins. | Shared | Both participants lose prohibited access immediately; test logs contain no message body/PII. |

Do not label messages “end-to-end encrypted” unless a real, reviewed E2E encryption protocol is implemented. TLS/provider encryption is not the same claim.

### Day 5 — Home feed, composer, and low-risk UGC slice · 5h

| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:30 | Lock first-week content types: approved text/polls first; photo uploads only if private storage + moderation are working. | Shared | No live video, disappearing media, or unmoderated story replies. |
| 0:30–2:15 | Implement feed/post/poll/reaction tables or RPCs, cursor pagination, accepted terms version, moderation status. | Backend | Feed returns approved posts only; create action starts pending when review is required. |
| 2:15–3:00 | Implement private media bucket policies, size/type limits, signed access, and EXIF/location stripping if photos are enabled. | Backend | Uploads cannot be listed or read by arbitrary users; denied files fail closed. |
| 3:00–4:30 | Build Home feed cards, campus filters, composer sheet, poll card, error/loading/empty states. | UI | Uses `home.png`, `drop smth.png`, `new post.png`, and `plan.png`; copy follows the PRD’s voice. |
| 4:30–5:00 | Test create/read/reaction/poll, paging, pending/rejected state, and offline retry. | Shared | No unreviewed item leaks into the public feed; retries are idempotent. |

If no moderation operator or review pipeline is available, ship text-only or seeded-only content in the pilot. The UI’s “moderation takes a few seconds” must not be a promise without an actual process.

### Day 6 — Reports, blocks, moderation queue, privacy, and settings · 5h

| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–0:30 | Define community standards, prohibited content, report categories, safety point of contact, and escalation owner. | Shared | The organization—not just the app—has a named person/process. |
| 0:30–2:00 | Implement reports, blocks, rate limits, and moderator-only actions with audit trail. | Backend | A reporter can submit; only authorized staff can review; accused user cannot see reporter identity. |
| 2:00–3:00 | Build the minimal moderation queue/action flow or a documented, access-controlled staging operator workflow. | Backend + UI | Staff can hide/remove content and restrict an account; every action is audited. |
| 3:00–4:00 | Implement privacy settings, notification preferences, profile visibility, and account deletion flow. | Backend + UI | Server re-checks the setting; delete behavior and retention rules are documented. |
| 4:00–5:00 | Safety regression: report + block from post/profile/chat, content removal, account restriction, notification privacy. | Shared | User can complete the safety path without leaving the app; no false “24h” SLA. |

Before external access, Google Play’s Child Safety Standards require published CSAE standards, an in-app feedback mechanism, appropriate action on CSAM, compliance with child-safety laws, and a designated point of contact ([policy details](https://support.google.com/googleplay/android-developer/answer/14747720?hl=en)). A report button alone is not the full safety system.

### Day 7 — Integration, security tests, device QA, and handoff · 5h

| Time | Work | Owner | Done means |
|---:|---|---|---|
| 0:00–1:30 | Rebuild database from migrations; run all RLS/DB tests, including negative cross-user and anonymous cases. | Backend | Clean staging setup succeeds; all expected denials are asserted. |
| 1:30–2:30 | End-to-end tests: signup/verification → profile → safe Discover → feed → report/block; optional accepted-connection chat. | Shared | No path bypasses the feature gates or moderation states. |
| 2:30–3:30 | Test Android at small and standard sizes, slow/offline network, image failures, keyboard, safe area, screen reader, Reduce Motion. | UI | No clipped primary actions, unreadable text, lost drafts, or motion-only feedback. |
| 3:30–4:15 | Security review: client bundle, secrets, storage, logs, rate limits, moderator roles, privacy/deletion. | Backend | No service-role secret in client/repo; no public bucket or unrestricted channel. |
| 4:15–5:00 | Build/share an internal preview, update API docs, record known issues and launch blockers. | Shared | Staging demo is reproducible; public release remains blocked until policy/operations gates pass. |

---

## 6. Paste-ready prompts for the coding agent

**How to use:** start a single agent conversation by pasting the Master Prompt once. At the start of each workday, paste that day’s prompt. If the coding agent is strictly backend-only, have it implement the backend deliverables and API contracts; assign the UI column to you or a mobile/UI agent. Keep work on the existing branch and do not ask the agent to switch branches.

### Master Prompt — paste once

```text
You are the backend-first senior engineer for ChapChap. Work in the existing repository and current branch. First inspect `git status`, README, package files, and existing code before editing. The repository currently appears to be a minimal README-only checkout; verify that rather than assuming. Do not switch branches, delete files you have not inspected, commit, or push unless I explicitly ask.

Source of truth: the ChapChap PRD v3 in my brief and the 44 PNG references in Google Drive folder “ChapChapreq” (https://drive.google.com/drive/folders/1b8UzRPZeeiBfIB9gjtbP5nZb76xfzhpz). Inspect the relevant screenshots before making a contract decision. If you cannot access Drive, stop and ask me to attach/export the required PNGs; do not invent visual or workflow details.

This product targets school-age users and the PRD includes dating/matchmaking. Do not enable romantic matching, romantic swipes/likes, Super Nkusiimye, stranger DMs, public profile-visitor tracking, live location, voice/video calls, or popularity scoring for minors. Default to a teen-safe, non-romantic community pilot with group/campus-content discovery. Keep adult-only dating as a separate future product decision requiring legal and store-policy approval. In any demo, use synthetic, non-identifiable seed data only. Do not use real student records or photos.

Proposed stack for a blank repo: Expo + React Native + TypeScript; Supabase Auth/Postgres/Storage/Realtime/Edge Functions. Confirm the actual repo and versions before scaffolding. If you are strictly backend-only, do not scaffold or edit the mobile UI: own Supabase/server work, migrations, tests, and integration contracts, and hand Expo setup to the UI implementer. Scaffold the mobile app only if the product owner explicitly assigns that work to you. Do not redesign screens if another implementer owns UI.

Security rules:
- Every exposed table gets deliberate grants, RLS, and allow/deny tests. Default deny.
- Derive identity from the authenticated session; never trust client-supplied user_id, campus, verified status, age, role, or moderation state.
- Keep date of birth, phone, student/admission ID, guardian details, and verification evidence out of public DTOs. Collect/store only what the approved flow requires.
- Never put a Supabase secret/service-role key in mobile code, public env, source control, or logs. Client may use only the project URL and publishable key with correct RLS.
- Use private media storage and authorized signed access. Use private Realtime channels and membership checks.
- Reports, blocks, moderation decisions, and account deletion need server-side authorization and an audit trail.
- Build idempotent operations, input validation, rate limits for abuse-prone endpoints, cursor pagination, and explicit pending/approved/rejected states for UGC.

Work in small vertical slices. Before each slice: state the plan and files to touch. After each slice: run relevant tests, fix failures, update `docs/API_CONTRACTS.md`, and report what is implemented versus gated/deferred. Do not claim encryption, verification, moderation, compliance, or store readiness unless the corresponding control is implemented and tested.

At the end of each day report: (1) changed files, (2) migrations/functions, (3) tests run and exact results, (4) feature gates, (5) known risks/blockers, and (6) the next smallest safe task. If time is short, defer optional features—not RLS, safety, or testing.
```

### Day 1 Prompt — architecture and foundation

```text
Day 1 (5 hours): implement only the foundation and contracts. Audit the repository and the ChapChapreq references, then write a short architecture decision record that states the chosen teen-safe pilot mode, what is gated, and why. If you are the backend-only agent, do not create or redesign mobile screens; establish the Supabase/server folder structure, migration/test conventions, environment variable names, and `docs/API_CONTRACTS.md`. Only scaffold the Expo/TypeScript baseline if the product owner explicitly assigns mobile setup to you. Add `.env.example` and Supabase client notes using a publishable key only; never add real secrets.

Extract the tokens and route/component requirements from `screen sample.png`, `components.png`, `nav settings.png`, `cards library.png`, `feedback system.png`, and `screen mpa.png`; record the exact screenshot filename beside each contract. Define safe DTOs and roles before building features. Do not build romantic matching, real student profiles, or an admin bypass.

Acceptance: backend/dev setup and migration/test commands are documented and reproducible; route/API map and policy feature gates are documented; lint/test commands work for the owned backend; if a separate UI scaffold is assigned, its owner confirms the app boots. Report missing Drive assets or Supabase credentials as blockers instead of fabricating them.
```

### Day 2 Prompt — identity, school verification, consent, profile

```text
Day 2 (5 hours): build the smallest safe onboarding backend. Add campuses, profile, verification challenge, and consent receipt migrations; use server-owned campus/verification state; write RLS for every table and tests for anon, own-user, and cross-user access. Implement a school verification function that returns only verified/pending/rejected and never returns the roster or submitted ID. Do not retain a school/admission number or full birthdate unless the approved legal/privacy design explicitly requires it; keep sensitive proof in a restricted location with a retention rule.

Document Auth/OTP, campus verification, profile setup, interests, privacy defaults, and consent API contracts for the UI implementer. Treat the screenshots `sign in 1.png`, `sign in 2.png`, `sign in 3.png`, `compus selection.png`, `age verification.png`, `set up face.png`, `remaining join in screens.png`, and `congrats.png` as references, not permission to skip guardian/consent review. Do not create a production OTP bypass. If phone OTP is selected, state the external SMS provider/configuration required and leave production delivery disabled until configured.

Acceptance: a user cannot self-verify, change their campus/age/role through profile update, or read another user's private data; onboarding can resume after interruption; invalid/reused codes are rejected; all DB tests pass.
```

### Day 3 Prompt — safe Discover backend and animation contract

```text
Day 3 (5 hours): build teen-safe, group-/interest-/campus-content discovery, not romantic matchmaking. Implement a cursor-paginated server query/function that applies eligibility, visibility, suspension, block, and report rules before ranking. Use deterministic, explainable ranking (campus diversity and shared interests only where permitted); no attractiveness score, gender/sexual preference ranking, exact location, or cross-age recommendation. Return an allow-listed DTO and add tests for every excluded case.

Document the API contract, paging/error behavior, and the state model for the UI implementer. Review `discover.png`, `dicover app.png`, `discover them.png`, `brina .png`, `homee.png`, `screen.png`, `swipe left.png`, `swipe right.png`, and `compass hub.png`. The visual card swipe may exist as a synthetic-data-only demo behind a hard server-side flag; no teen romantic action endpoint may be reachable.

Acceptance: paginated results are stable and duplicate-safe; blocked/private/suspended profiles do not leak; no real-user romantic swipe/match exists in teen mode; API docs list fields and failure states. Run the database tests and report the results.
```

### Day 4 Prompt — consent-based connections and gated messaging

```text
Day 4 (5 hours): first confirm whether the pilot is approved to enable any 1:1 chat. If not, implement only the disabled contract/fixtures and do not create a deliverable stranger-DM path. If approved, implement explicit connection request/accept/reject and conversations where both users are verified and eligible; require accepted connection status and no block for every chat read/write.

Use private Realtime channels and RLS membership checks. Add rate limits, message length validation, pagination, idempotency, and a test that a blocked/non-member user cannot read, subscribe, or send. Do not add phone/call/video, location, voice notes, disappearing photos, or “end-to-end encrypted” copy. Review `chats.png`, `empty chat.png`, and `active chat.png`; document the API contract for the UI implementer.

Acceptance: all unauthorized joins/writes are denied; blocking or revoking the connection removes future access; reconnect/retry does not duplicate a message; no message content or phone number is written to logs; all DB/Realtime tests pass.
```

### Day 5 Prompt — moderated feed, post composer, storage

```text
Day 5 (5 hours): build the low-risk UGC slice. Implement feed/post/poll/reaction data and APIs with accepted-terms version, author ownership, pagination, and explicit moderation states. Public feed queries must return approved content only. Use idempotent reactions/votes. If a human moderation workflow is not ready, keep user photo upload disabled and use text/polls or synthetic seed content only.

If photos are approved for staging, configure a private bucket, file type/size limits, signed reads, owner checks, and image metadata/location stripping; add denied-access tests. Do not use a public bucket or expose raw storage paths. Review `home.png`, `new post.png`, `drop smth.png`, `plan.png`, `special cards.png`, and `posting story.png`; document what is implemented and what remains gated (video, stories, music, replies, highlights).

Acceptance: unapproved content never appears in public feed; unauthorized media reads fail; create/retry cannot duplicate posts; owner-only edits/deletes are enforced; all RLS/storage tests pass.
```

### Day 6 Prompt — safety, moderation operations, privacy, deletion

```text
Day 6 (5 hours): implement the minimum operational safety system, not just a report button. Add reports, blocks, moderator roles/actions, audit records, rate limits, and a server-authorized review workflow. Reporter can see only their own report status; reported user cannot see reporter identity or evidence; only the moderator role can change moderation status. A block must affect Discover, feed, connections, and chat queries.

Implement privacy preferences, profile visibility, in-app notification preferences, and account deletion orchestration with a written retention policy. Review `safety system.png`, `settings for you.png`, `your space.png`, `profile views.png`, `badge screen.png`, `what s new.png`, and `notify me.png`. Keep public profile views, “Hot Profile,” leaderboards, online tracking, and misleading 24-hour SLA copy disabled. Record a real child-safety point of contact and escalation procedure as a release prerequisite; do not invent the contact.

Acceptance: report/block works from each supported object; moderator-only actions are tested; blocked content becomes inaccessible; deletion behavior and retained safety evidence are documented; notification payloads reveal no sensitive details; all safety/RLS tests pass.
```

### Day 7 Prompt — hardening, test run, and handoff

```text
Day 7 (5 hours): stop adding optional features. Rebuild the staging database from migrations and run the full database/RLS/storage/Edge Function suite, including negative tests. Run the core end-to-end flows: signup/verification/consent → profile → safe Discover → approved feed → report/block; only run chat if the explicit policy gate is open. Fix failures before writing “done.”

Audit the mobile bundle and repository for secrets, public buckets, unguarded Realtime topics, unsafe profile fields, unbounded queries, missing rate limits, and production use of test OTPs. Check Android at a small viewport, slow/offline network, accessibility/reduced motion, and image-load failure with the UI implementer. Build only an internal preview; do not submit publicly until the store/legal/safeguarding checklist is signed off.

Deliver `docs/API_CONTRACTS.md`, migration/setup instructions, test commands/results, sample synthetic accounts, feature-gate list, known issues, and a clear “not launch-ready” list. Acceptance is a reproducible staging MVP—not a claim of store approval or production safety.
```

---

## 7. End-of-week acceptance checklist

### Engineering

- [ ] App starts from a clean checkout; environment setup is documented; `.env` and real credentials are not committed.
- [ ] Migrations build a fresh staging database reproducibly.
- [ ] Every exposed table and storage path has deliberate grants/policies plus allow-and-deny tests.
- [ ] Client uses only the publishable key; no service-role/secret key is in the app bundle, repo, logs, or screenshots.
- [ ] Discovery/feed use pagination; user writes are validated and idempotent; retry/offline states are explicit.
- [ ] Chat is unavailable unless the policy gate is open, and then only accepted connections can use it.
- [ ] Every screen has loading, empty, error, offline, and disabled states; there are no dead buttons or broken images.
- [ ] Android smoke test passes; iOS is at least checked for route/layout compatibility if an iOS build environment is available.

### Safety and privacy

- [ ] The product owner has chosen the intended audience and store-policy track; no mixed teen-dating behavior is enabled.
- [ ] The app has a documented legal/privacy review for children’s data, consent, school verification, retention, and hosting location.
- [ ] Terms/community standards are accepted before users create UGC; report/block are available at the point of use.
- [ ] A staffed moderation owner, child-safety point of contact, escalation process, and evidence-handling rule exist before external users are invited.
- [ ] No real student photo, ID, DOB, phone, timetable, or location is present in test seed data.
- [ ] No unsupported “verified,” “safe,” “encrypted,” or “reviewed within 24 hours” claim is shown.
- [ ] Account deletion and any necessary safety-evidence retention are documented and tested.

### Visual QA

- [ ] Screens are composed from real components and tokenized styles, not flattened screenshots.
- [ ] Purple/campus/interest tokens and typography follow the provided specs; contrast remains readable.
- [ ] Motion follows `swipe left.png`/`swipe right.png` only where the feature is allowed; Reduce Motion works.
- [ ] Tap targets, keyboard handling, safe areas, small screens, text scaling, and screen-reader labels are checked.
- [ ] The interface uses the PRD’s Ugandan voice naturally, especially in Discover, empty states, and confirmations.

---

## 8. Deferred after the one-week MVP

Do not try to squeeze these into the 35-hour slice: production-grade age assurance; the 18+ dating track; public romantic swipe/matching for teens; Super Nkusiimye; open/stranger messaging; voice/video calls and voice notes; stories/disappearing media; live video; music streaming/licensing; automatic media moderation at scale; advanced recommendation ML; public profile-visitor analytics; “Hot Profile”/campus leaderboards; event/meetup coordination; push-notification production setup; full iOS store release; and a complete staff moderation console if the pilot has no operator.

The next phase should be planned from measured pilot feedback, a privacy/threat review, and real moderation capacity—not from adding every mockup to the app.

---

## 9. Research links

- Google Play, Child Safety Standards for Social/Dating apps: [1](https://support.google.com/googleplay/android-developer/answer/14747720?hl=en).
- Google Play, current Developer Program Policy including the requirement that core matchmaking/dating apps block minors: [2](https://support.google.com/googleplay/android-developer/answer/17190352).
- Apple App Review Guidelines, especially 1.2 UGC safety/filter/report/block and its warning on objectification/hot-or-not-style apps: [1](https://developer.apple.com/app-store/review/guidelines/).
- Uganda Data Protection and Privacy Act, 2019 (ULII/Laws.Africa): [1](https://ulii.org/akn/ug/act/2019/9/eng@2019-05-03/source).
- Supabase Row Level Security, grants, policies, and testing: [1](https://supabase.com/docs/guides/database/postgres/row-level-security).
- Supabase API keys and the distinction between publishable and secret/service-role keys: [10](https://supabase.com/docs/guides/getting-started/api-keys).
- Supabase Realtime authorization: [5](https://supabase.com/docs/guides/realtime/authorization).
- Supabase phone sign-in and SMS provider setup: [1](https://supabase.com/docs/guides/auth/phone-login).
- Supabase Expo React Native quickstart: [2](https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native).
- Expo animation guide / Reanimated: [1](https://docs.expo.dev/develop/user-interface/animation/).

Recheck the live store policies and obtain local legal advice immediately before any public release; policies and the app’s final declared audience/features can change the outcome.
