# ChapChap: student experience review and three-day school launch playbook

**Review date:** 1 December 2026
**Product direction:** real school community for ages 17–20, no school/identity verification workflow, no demo accounts or sample content in a real release.
**Capacity:** 3 days × 3 hours = **9 hours of owner/agent work**, plus specialist, school and external waiting time described below.

> **Bottom line:** this is currently a synthetic prototype, not a school-ready social service. Removing the word “demo” would not create a real feed, real accounts or a staffed safety system. Do not ship a misleading version. The achievable first milestone is a small, genuinely working, safe pilot scope, **if** the prerequisite decisions and controls are in place; otherwise finish a polished synthetic prototype with an honest no-go. Nine hours cannot guarantee a full-school launch or perfection.

## 1. Scope and evidence: what was actually reviewed

I inspected the route map, runtime repository selection, UI components, demo/local backends, existing migrations, safety and release handoffs, CI state, and the automated mobile tests. I walked through the intended journey **in source and tests**, imagining a new student; this is not a substitute for hands-on observation or research with actual students. A preview server was restarted after its old cached bundle failed; it successfully reported a server bundle, but **no interactive browser or Android-device walkthrough, screenshot review, screen-reader test, production backend test or whole-school load test was completed**. Visual quality, actual latency, and every button's device behavior remain unverified. Findings below distinguish code facts from likely student-experience risks.

On the current uncommitted workspace, `cd apps/mobile && npm run check` passed: typecheck, lint, **44 suites / 240 tests**. There were React `act(...)` warnings in Discover, Feed and My Space tests. These tests include mocks and demo flows, not proof of a functioning live service. The latest observed main-branch run `46690001233` had Quality checks and RLS verification passing, while the Android APK job was still running at the time checked; its final result was not confirmed. `git diff --check` passed. Prior age-copy changes remain uncommitted.

### Product question that must be resolved

“Whole school” and “17–20 only” may conflict: many schools have students outside the target range. **Do not assume the whole school is eligible.** Ask the owner whether the intended launch is only the 17–20 cohort at one school, or whether the audience policy is changing. If all ages are intended, pause and perform a new legal/safeguarding and platform-policy review. No verification is the owner's stated choice: never add school codes, roster checks, ID checks or an identity badge by stealth. But a self-attested checkbox is bypassable and cannot prove age or reliably enforce separation between minors and adults. Counsel and the safeguarding lead must decide whether the required protections can be delivered with this constraint; if not, keep affected features and real-user access off. Campus selection is not school membership proof, so this design cannot honestly promise a closed student-only network without a separately approved method consistent with the owner's policy.

## 2. Student journey: review and fixes

**Severity:** P0 = blocks safe real-user launch; P1 = blocks an acceptable first pilot; P2 = polish or later enhancement. File references are starting points, not proof every interaction works.

| Journey | Evidence / likely experience | Severity and mitigation |
|---|---|---|
| First launch and login | `WelcomeFlow.tsx` can offer a synthetic local account; `auth/config.ts` selects demo, local Supabase or unavailable and rejects hosted public Supabase. Email/password UI exists. | **P0:** build a separate fail-closed real-release configuration with an approved hosted backend and real login, no demo route/fallback/fixtures; test missing/malformed config and release artifact. Support account recovery and abuse protections before real use. No OTP, magic links, phone or SMS. |
| Onboarding | `AgeConsentGate.tsx` and `WelcomeComplete.tsx` now describe the intended 17–20 audience and explicitly state demo/no check. UI currently collects no age and does not establish eligibility. | **P0:** product/counsel approve eligibility, 17-year-old protections, consent/permission, withdrawal and aging out compatible with no verification; implement server-side safeguards and versioned records only as approved. Keep demo disclosures while demo is present. Choose accessible, short copy and show why each field is needed. |
| Campus and interests | `DiscoverScreen.tsx` has campus/interest filtering, loading and errors; `FeedScreen.tsx` imports `DEMO_CAMPUSES`/`DEMO_INTERESTS`. Profile editing calls them sample campuses. | **P0:** separate real campus/interest catalog from fixture imports, publish approved catalog, authorize all group/feed scopes server-side; labels must not imply verified school membership. **P1:** make selection and empty states understandable, test two campuses and unknown labels. |
| Home / feed | `FeedScreen.tsx` has 20-item cursor pagination, de-duplication, approved-content checks, draft persistence and retry paths. `FeedPostCard.tsx` hardcodes “Campus community”, sample badge for fixture posts, and “replies paused”; report accessibility hint says prototype reports are not sent. | **P0:** real read/write, moderation approval, visibility/block checks, authenticated identity and data isolation; prove two-account feed and actual moderator action on isolated staging before enabling. Fix accessibility hint according to truthful capability. **P1:** meaningful author attribution only if privacy policy permits, accurate time, clear loading/empty/error, retry and pending/rejected feedback. A fresh school feed with no content must be honestly empty, not populated by fake students. |
| Compose, polls, reactions | Composer has draft validation, idempotency and pending/moderation states. Some content formats and open replies are deliberately paused. | **P0:** safe permitted content only, server validation/rate limits, duplicate/retry protection and moderator workflow. **P1:** test drafts, network loss, failed submission, duplicates, vote/reaction state and restart. Keep media/replies disabled until abuse review and staffed moderation. |
| Discover / groups | Discovery has catalog loading, filtered lists, skeletons, pagination and a reduced-motion hook. This establishes useful UI infrastructure, not proof live group access is safe or meaningful. | **P0:** isolate groups and content by server-authorized scope; a user-editable campus choice is not authority. **P1:** sensible empty/no-results actions and explain what joining does; test controls with large text and low bandwidth. |
| Mukwanos / connections | `MukwanosScreen.tsx` uses demo or local connection repository, with accepted/pending states; chat implementation depends on accepted synthetic connections. | **P0:** explicit request/accept/decline, per-account authorization, block enforcement, anti-harassment controls and age/minor policy. Do not claim all people are classmates. **P1:** explain the local term “Mukwanos” for new users and provide empty-state guidance. |
| Chats | `ChatScreen.tsx` explicitly permits only synthetic accepted-connection chat; real/local accounts use `DisabledChatRepository`. | **P0:** keep off for actual users until a reviewed policy for 17-year-olds and adults, accepted relationships, safeguarding, private authorization, block/report and staffing are operational and tested. If that cannot be done under no-verification, the pilot has no chat. Avoid leaving a dead primary tab in a release; hide or clearly explain it without implying availability. |
| Notifications | Real accounts use `DisabledNotificationsRepository`; the current UI explicitly says delivery is not configured. | **P1:** either remove the nonfunctional release entry or implement private authenticated notifications and actual preferences with tested delivery; do not show fake unread counts. Push is optional for a first pilot. |
| Profile, settings and deletion | UI has edit, privacy preferences, sign-out, safety and delete. `DeleteAccountScreen.tsx` claims this prototype has no posts, while UGC migrations/repositories exist; actual retention and deletion scope are not proven. Campus visibility is currently just a preference; no public profile browser. | **P0:** reconcile deletion text with actual schema, test Auth, content, reports, audit, backups and approved retention exceptions end to end; provide external deletion path if required. Do not claim a privacy toggle restricts data unless server enforces it. **P1:** keep settings labels specific and reversible; test failed save and sign-out. |
| Reporting and safety | `ReportSheet.tsx` says demo reports stay on device; moderator queue from prior audit was global to assigned moderators, not trusted-campus scoped; staffing and delivery are not verified. | **P0:** provision trained reviewers and escalation, private evidence, server-authorized scoped queues, block enforcement, durable report delivery, audit and monitoring; prove end to end using synthetic staged accounts. Keep warnings honest. Reports are not emergencies; disclose actual channels. |
| Navigation/accessibility | Five labeled tabs, safe-area handling, minimum touch target tokens and some accessibility labels exist. React list-test `act` warnings remain. | **P1:** audit TalkBack, focus, contrast, large fonts, one-handed reach, keyboard and Android back on real devices; labels and roles are not proof of accessibility. Remove dead routes or clearly mark unavailable ones. Fix async tests without silencing warnings. |
| Network and performance | Pagination, retry and offline UI exist in source; no school-scale load or real-phone performance evidence. | **P1:** low-bandwidth/offline/reconnect tests, bounded requests, cursor stability, request cancellation and safe retry; monitor errors and quotas without logging private content. **P0** if failures could expose data or duplicate abuse actions. |

## 3. Current launch gaps: concrete evidence and solution order

1. **No real release backend:** `apps/mobile/src/auth/config.ts` is intentionally local/private-only and `src/backend/runtime.ts` maps real/local users to disabled chat and notifications. Solution: in staging, design a reviewed hosted configuration using public URL and publishable key only; restrict releases to explicitly configured project/environment; never embed service-role key. Require Auth session-derived identity, TLS, RLS/grants, RPC-level authorization, limits and tested rollback. No remote project changes without owner permission.
2. **No authorized school-only membership:** no verification means neither self-selected campus nor an email address alone proves school membership. Define scope honestly and review legal and safeguarding risks. If the school requires restricted membership incompatible with the owner's choice, stop and ask for a product decision.
3. **No proven age/minor model:** there is no actual age check. Legal and safety review must decide whether this audience and all desired interactions can operate without verification. Do not rely on a client flag, guessed age or campus. Keep unreviewed capabilities off.
4. **Feed is not proven live:** demo repository and fixtures are separate from local Supabase repository, and the latter is not evidence of a hosted functioning service. In a staged real stack, exercise create → pending → authorized review → approved feed → react/vote → report → moderation removal → reload and two-account isolation. Test pagination, failure, retries, abuse, RLS and direct RPC bypass; no live freeform UGC until staffing and moderation are ready.
5. **Demo removal must be a build property, not a cosmetic trick:** audit all `demoData`, `Demo*Repository`, sample images/names/catalogs, fallback env configuration, stored demo session and build artifacts. Decouple genuine seed catalog (if explicitly approved) from synthetic people/posts. A real release build must fail closed with no demo login, fixture content, demo-only notices or network fallback; add static/integration/artifact tests. Keep fixtures for tests/dev in separate modules, unless the owner specifically wants them deleted from the repository too. Clear demo local storage only after checking key ownership and migration behavior; never touch real account data. For legacy demo data, reset local demo keys only, with no silent claim of account deletion. Do not remove transparent warnings from demo builds.
6. **Operations and deletion not proven:** moderator workflow, contact, staffing, retention, deletion and privacy documents require actual people and real tests. School-wide invitations create operational load: plan capacity and escalation before inviting anyone.
7. **Ship and store:** obtain owner-controlled signing, actual artifact inspection, device QA and accurate Play disclosures; internal testing involving real students still requires appropriate privacy/safety controls. Android target API and Play policy must be checked at build time, not copied from old notes.

### First pilot: suggested minimal feature set

Start with real email/password accounts, honest onboarding, profile/settings, approved community group catalog and a read-only, moderator-published announcement feed. Add student-authored posts and reactions only after the complete reviewed moderation and abuse workflow is operating. Keep chat, media, unrestricted replies and notifications off or absent until separately ready. This is a **proposed choice**, not a school approval or a claim of implementation. Without a feasible access/minor-protection model and all P0 controls, even this real-user pilot remains blocked.

## 4. Three-day resource allocation

Three hours per day is the owner's active working budget, not the total time required from other people. External approvals, hosting setup, staffing and Play review can run in parallel but are not guaranteed inside the nine hours.

| Role / resource | Allocation and responsibilities |
|---|---|
| Owner (you) | 9 hours over 3 days: approve scope, answer decisions, provide test phone, authorize staging/build, review daily results and decide go/no-go. Never share credentials with agent. |
| AI coding agent | Within the same 9 hours: audit, implement one safe vertical slice at a time, write and run tests, record exact evidence. Agent does not certify legal compliance, device QA, actual staffing or school approval. |
| Backend/security reviewer | Separate availability: review grants/RLS/RPCs, privacy, load, deletion, migrations and rollback; schedule early, timing to be agreed. |
| Safeguarding lead + trained deputy | Separate ongoing operational capacity, not merely 9 hours: review 17–20 policy, escalation, reports, realistic coverage and emergency response; verify inbox and handover. Proposed SLAs are not demonstrated. |
| Lawyer/privacy lead | External review in parallel: minor protections, consent/permission, data controller, cross-border hosting, retention, deletion and school relationship. Timing/cost unknown. |
| School decision-maker | Confirm actual affiliation/permission, intended cohort, communications and participation rules; do not assume endorsement or access to a roster. |
| QA | Owner on Android phone plus a second tester/device if available; synthetic/staging data only. No real student participants until approvals and controls pass. |
| Infrastructure | Approved separate staging Supabase project, authenticated GitHub CI, Android SDK/CI, test devices and eventual owner-controlled signing. Costs/quotas unknown: obtain actual quotes; avoid claiming a free tier is sufficient for school scale. |

### Daily schedule

**Day 1 — 3 hours: truth, decisions, student journey**
- 0:00–0:25: establish baseline, current CI/branch, screen inventory; owner resolves 17–20 vs whole-school target and campus semantics.
- 0:25–1:10: source and actual-device student walkthrough where available; record navigation, screenshots, loading/error/empty, safety, accessibility and all demo references.
- 1:10–2:15: create real-release architecture and demo isolation plan; get counsel/safeguarding input started. Implement a small safe UX improvement if unblocked.
- 2:15–3:00: focused tests, scope selection, Day 1 handoff; no-go if no safe access model.

**Day 2 — 3 hours: feed vertical slice and safety**
- 0:00–0:20: verify approved design and isolated staging; do not configure a real project without authorization.
- 0:20–1:35: implement smallest real backed read-only announcement feed, or another approved safe slice; remove demo fallback in the release configuration only.
- 1:35–2:30: server authorization/RLS and two-account positive/negative tests, report/block path and operational dependencies; if safety model is unresolved keep writes/launch off.
- 2:30–3:00: mobile checks, native Supabase tests or explicit blocker, handoff and rollback instructions.

**Day 3 — 3 hours: real-service proof, QA and launch decision**
- 0:00–0:30: audit artifact for demo account/fixtures and secrets; check feature flags and empty-state behavior.
- 0:30–1:30: end-to-end staged two-account journey, moderation and deletion where approved, failure/permissions/accessibility; actual phone tests when available.
- 1:30–2:15: create/install traceable test APK if authorized and available; inspect package, manifest, signing and target API. Capture exact results; do not submit or deploy by default.
- 2:15–3:00: list residual risks, operational and school approvals, exact costs/quotas and decisions; provide separate synthetic demo / real pilot / full-school / Play go-no-go.

**Cut scope, not safety:** if an hour overruns, defer visuals, notifications, media and chat first. Never skip authorization, moderation, deletion or minor protections to meet a deadline. If infrastructure blocks work for 45 minutes, use documented synthetic fixtures and leave live-service acceptance blocked.

## 5. Copy-and-paste prompts for the AI agent

### Shared instructions — paste once

```text
Work only on the current Arena branch and preserve existing uncommitted work.
Do not commit, push, open or merge a PR, deploy, modify a remote Supabase
project, invite users or publish without my explicit approval. First inspect
current source, git status, CI and test environment; announce files and plan.

I want a real, school-wide community with no demo accounts, fake people,
fake posts or sample data in a release. Target is ages 17–20 and I do not want
school, identity or age verification workflows. Ask me whether the target is
only the school's 17–20 cohort: do not assume every student is in that band.
A self-selected campus, self-declared age, checkbox or email is not proof of
identity, school membership or age. Discuss conflicting requirements rather
than adding verification by stealth. If 17-year-old safeguards cannot be
satisfied without a rejected verification method, keep the affected features
and real access off and explain the conflict.

Do not hide honest demo notices in a demo build. Separate test/dev fixtures
from a production build, eliminate fallback to fixtures, and demonstrate that
release mode has real services or fails closed. Keep romantic features,
stranger DMs, public presence/visitor lists, precise location, popularity
scores, calls, leaderboards, real-user chat and unrestricted uploads off until
reviewed and tested. Email/password only, no OTP, magic links or phone/SMS.
Use fictional test data, never student personal data. No service role or
secrets in app code, Git, screenshots, logs or chat. Use authenticated server
identity, minimal DTOs, RLS/default-deny, careful grants and server-side
validation for every route/RPC. Keep migrations forward-only and never erase
unknown live data. No claims of encryption, staff response times, school
endorsement, legal compliance, working reports or Play approval without proof.

Use the 20 reference repos in this playbook for principles only; check actual
license and Expo SDK 58 compatibility before copying/adding any dependency.
At each handoff state evidence, commands/results, gaps, gates, changed files and
next smallest task. Ask for credentials only through approved secret stores,
never in chat. Do not fabricate test/device/CI results.
```

### Day 1 prompt

```text
DAY 1 (3 hours): Review every route and major action as a first-time student:
welcome, login, onboarding, home feed, compose, Discover, Mukwanos, chats,
profile, edit, settings, safety, report/block, notifications and deletion.
Inspect source, tests, real runtime paths and native/web preview. If you can
operate an actual Android phone, record steps/screens; otherwise label all
visual and interaction assessments unverified and give me the exact checklist.
Map each control to its repository/RPC and state whether real, demo, local,
disabled or unavailable. Note error, empty, loading, keyboard, back navigation,
large text, TalkBack, contrast, offline and retry behavior. Don't mistake
mocked component tests for real backend/device proof.

Audit all demo fixtures, login paths, fallbacks and wording, including bundle
imports and stored keys. Propose an isolated real-release path that has no
fake people/posts/account or demo mode, but retains honest fixture labeling
for any dev preview. Separate the actual campus catalog from demo data. Identify
unsafe assumptions in the 17–20/no-verification model, school-only promise,
moderation and account deletion. Ask me for decisions and create a prioritized
P0/P1/P2 issue table with evidence and specific acceptance tests. Apply only a
small safe UX slice if time allows; don't open real access. Run relevant tests,
write the Day 1 handoff and highlight what must happen outside the session.
```

### Day 2 prompt

```text
DAY 2 (3 hours): Read the Day 1 handoff and my decisions. Implement only the
smallest approved, fully authorized feed/community vertical slice in isolated
staging. Prefer real read-only moderator-published announcements; student UGC
requires the full agreed moderation and safety workflow. Keep chat and media
off. If prerequisites or explicit remote-project permission are missing,
work locally and state the live feature remains blocked.

Design a build-specific production runtime using only a publishable key and an
approved hosted endpoint; fail closed if configuration is missing; do not
silently fall back to demo. Remove demo session entry and fixtures from the
real release path and bundle, but leave dev notices truthful. Do not trust
client-supplied campus, ID, age, consent or role for authorization. Implement
RLS/grants and RPC checks for approved scope; specify approved consent and
safety requirements without claiming a bypassable age checkbox is proof.

Test two synthetic accounts, anonymous and unauthorized users, cross-user and
cross-scope access, blocked/suspended users, server bypass, cursor pagination,
duplicates, network errors, retry, fresh empty feed and feed after restart.
Test create/pending/review/report/removal only if the associated features and
staffing are approved. Use native Supabase reset/pgTAP when available; if not,
record missing native tests, not a mock substitute. Run mobile tests, update
API_CONTRACTS and handoff; explain migration and rollback. Don't deploy.
```

### Day 3 prompt

```text
DAY 3 (3 hours): Inspect Day 1/2 handoffs and remaining gates. Verify that the
real release artifact and runtime contain no demo account path, fixture people,
fake feed, sample campus content or silent demo fallback; a new account must
see a truthful empty state when no real approved content exists. Keep warnings
in any synthetic build. Check build config, JS bundles, local storage migration,
secrets, logging, app permissions and external endpoints. Run complete mobile
checks plus native database/Edge tests on an isolated stack; distinguish any
unavailable or historical test from current proof.

Run a staged, two-account end-to-end journey for every enabled action and
observe error/retry/offline/pagination/authorization/moderation. Test actual
report delivery and deletion end-to-end only where operationally provisioned;
otherwise keep them blocked and describe the missing evidence. Provide a phone
checklist for install, startup, small screen, large font, TalkBack, keyboard,
back, app restart and slow network. If no phone, mark every device test unrun.

If I authorize a build, produce a traceable APK for the intended environment;
report source SHA, build ID, hash, package/version, target API, manifest,
signing type and expiry. A debug/demo APK is not production. Do not publish.
Give a final full-school go/no-go, list outstanding owner, legal, school,
safeguarding, backend, Play, device and performance work and prioritise next
steps with realistic resource needs. No claim that nine hours guarantees launch.
```

## 6. Twenty research references — selected, not a proven global ranking

These are **20 relevant, high-visibility or official open-source references**, not a verified ranking of the best 20 social-app repositories in the world. GitHub star counts were read from the API on 1 December 2026 and change; stars measure popularity, not safety or suitability. References include framework, UI, testing, backend, community and security projects because no single social-app repo covers the full task. Principles only; no code has been copied. Check project licenses and transitive licenses at the time of use. Web-only libraries are design references, **not** drop-in React Native components.

| # | Repository | Stars then | What to study for ChapChap | License reported by GitHub |
|---|---|---:|---|---|
| 1 | [React Native](https://github.com/facebook/react-native) | 127,034 | Native accessibility, controls and rendering | MIT |
| 2 | [Expo](https://github.com/expo/expo) | 53,909 | SDK, Router, builds and platform compatibility | MIT |
| 3 | [React Navigation](https://github.com/react-navigation/react-navigation) | 24,529 | Tabs, back behavior, accessible navigation | API unreported; check repository |
| 4 | [React Native Elements](https://github.com/react-native-elements/react-native-elements) | 25,875 | Consistent mobile components and states | MIT |
| 5 | [React Native Paper](https://github.com/callstack/react-native-paper) | 14,506 | Accessible Material mobile UI patterns | MIT |
| 6 | [Gesture Handler](https://github.com/software-mansion/react-native-gesture-handler) | 6,808 | Accessible, deliberate gesture behavior | MIT |
| 7 | [Reanimated](https://github.com/software-mansion/react-native-reanimated) | 11,112 | Motion with reduced-motion alternatives | MIT |
| 8 | [FlashList](https://github.com/Shopify/flash-list) | 7,255 | Measure scalable list performance before adding | MIT |
| 9 | [React Native Testing Library](https://github.com/callstack/react-native-testing-library) | 3,431 | User-oriented component tests and asynchronous behavior | MIT |
| 10 | [Maestro](https://github.com/mobile-dev-inc/Maestro) | 16,574 | Real-device user journey automation | Apache-2.0 |
| 11 | [Now in Android](https://github.com/android/nowinandroid) | 22,157 | Android architecture, offline and app quality; not React Native | Apache-2.0 |
| 12 | [Radix UI Primitives](https://github.com/radix-ui/primitives) | 19,723 | Accessibility patterns for dialogs and focus; web only | MIT |
| 13 | [shadcn/ui](https://github.com/shadcn-ui/ui) | 129,650 | Consistency, component composition and states; web only | MIT |
| 14 | [Material UI](https://github.com/mui/material-ui) | 99,434 | Design, states and accessibility guidance; web only | MIT |
| 15 | [Discourse](https://github.com/discourse/discourse) | 48,147 | Community discussion, moderation queue and visibility | GPL-2.0; review obligations |
| 16 | [Mastodon](https://github.com/mastodon/mastodon) | 50,628 | Timeline, report, mute, block and moderation ideas | AGPL-3.0; review obligations |
| 17 | [Friendica](https://github.com/friendica/friendica) | 1,704 | Social privacy and community interaction concepts | AGPL-3.0; review obligations |
| 18 | [Mattermost](https://github.com/mattermost/mattermost) | 39,760 | Team/channel permissions and operational controls | API reports NOASSERTION; inspect mixed licensing |
| 19 | [Supabase](https://github.com/supabase/supabase) | 115,719 | Auth, Postgres RLS, local testing and hosted operations | Apache-2.0; inspect package licenses |
| 20 | [OWASP Cheat Sheet Series](https://github.com/OWASP/CheatSheetSeries) | 34,275 | Authorization, privacy, logging and threat modeling | CC-BY-SA-4.0 |

Counts are contextual, not a recommendation to install libraries. The Expo app currently uses SDK 58 and React Native 0.88.1; verify any dependency's exact peer/native compatibility before use. Existing license and legal obligations apply to copied code or text; obtain review first.

## 7. Launch gate and evidence checklist

- [ ] **Audience:** owner decides whether whole school means only ages 17–20; school agrees to intended scope; counsel and safeguarding approve the no-verification model and required minor protections.
- [ ] **No demo in real release:** no demo login, fallback, people/posts/assets or fake metrics; genuine approved catalog only; release fails closed on config errors; empty states are real.
- [ ] **Real data path:** approved staged and production environments, real Auth and data, correct project, no secrets in client, least privilege, backups and tested recovery.
- [ ] **Server safety:** Auth-derived identity, audited grants/RLS/RPCs, isolated scopes, abuse limits, blocks, approved content, positive and negative native tests, safe feature flags.
- [ ] **Human safety:** real report delivery and staffed trained reviewers, documented escalation and monitoring, contact tested, protection of evidence; no unsupported SLA claim.
- [ ] **Privacy/deletion:** counsel-approved notices, data inventory/retention and withdrawal; tested in-app/external deletion, backup/evidence exceptions honestly disclosed.
- [ ] **Quality:** actual two-account staged journey, Android device and accessibility checks, low-network and load testing at expected school volume, fixed P0/P1 findings.
- [ ] **Distribution:** known source SHA, package, signature and manifest; appropriate Play listing, target API, data safety, child-safety and testing requirements reviewed; no release without authorized owner action.

Until all applicable gates pass, the answer for a real student pilot, whole-school rollout and public release is **NO-GO**. A synthetic preview can be used for design review if it is clearly labeled and uses no real student data.
