# ChapChap: teen-perspective social app review

**Review date:** 2 December 2026

**Verdict:** promising identity and safety-minded prototype, but not yet a compelling or safe real-user social product. A synthetic demo can feel fuller than the real app. Do not recruit real students until the safety, staffing, privacy and release gates are met.

## What I actually reviewed

I inspected the current working-tree source for welcome, sign-in, onboarding, Home/feed, Discover, Mukwanos, Chats, My Space, notifications, reporting, moderation, backend selection and relevant migrations. I reviewed the GitHub Vercel web-design guidelines, Anthropic webapp-testing guidance, and Matt Pocock's grill-me/grilling guidance as **review methods**, not as proof that their tools ran or as instructions overriding this project. I did not locate a specific GitHub repository for the separately named Design Critique or Browser Use skills; the critique below applies similar principles rather than claiming their execution.

I installed dependencies and started an Expo development server configured for **synthetic demo only**. I attempted Playwright/Chromium at a phone-sized viewport, but Chromium could not launch because the sandbox lacks `libnspr4.so`, `libnss3.so` and `libnssutil3.so`. Therefore **I did not navigate the rendered app**, capture screenshots, verify visual layout, measure performance, use TalkBack/VoiceOver, or test on a real device. Descriptions of screens below are based on code and copy, not a claim of lived teen testing. I am not a teen; the quotes are hypothetical reactions, not research. The working tree contains extensive existing changes; this review did not reset or overwrite them. Source-level observations may differ from a particular deployed APK or hosted build.

## Straight verdict

**Would a teen probably try it?** Possibly: campus identity, a recognisable local word such as Mukwanos, shared interests and a friendly brand give it a reason to exist. But we have not tested appeal with actual teens, so a retention percentage or viral prediction would be invented.

**Would I expect them to stay today?** Unlikely as a real social app: joining is closed, real chat is disabled, posts require human approval without an established publishing operation, and media/replies are paused. These safeguards are appropriate given current risks, but they mean that the product currently makes a bigger social promise than it can deliver. Attractive cards cannot fix an empty or unstaffed social graph.

**The key question:** why open ChapChap instead of the group chats a student already uses? A focused answer could be “find one safe, relevant campus community and join a genuinely useful school-interest conversation”—but that remains a hypothesis to validate, not an approved pilot scope.

## Walkthrough: what a first-time teen might think

### 1. Welcome and joining

- **What exists:** `WelcomeFlow.tsx` presents “Your campus crew, all in one place,” Join and existing-account buttons. `AuthMethodPicker.tsx` offers email/password, a development-only demo entry and “Join ChapChap”; `EmailAuthScreen.tsx` implements sign-in and email-reset request.
- **Likely reaction:** “Sounds like my campus, but what will I actually be able to do? Are my friends here?” Branding is more memorable than a generic enterprise login, but the first screen gives little concrete value or privacy explanation.
- **Specific friction:** method picker states account creation unavailable, but still renders a tappable Join link; it sends a visitor toward a closed sign-up path. Email configuration language mentions Supabase, which is an implementation detail, not helpful to a teen. Password reset requests an email but the full recovery/new-password flow is not proven.
- **Fix:** when signups are closed, replace the join CTA with an honest “Invites not open yet” explanation and a working, approved way back. In a synthetic preview identify sample data before entry. For an approved future pilot, complete secure reset and test error states; explain the value in one line (“See campus posts, find interest groups”) without promising unavailable chat.

### 2. Onboarding and privacy

- **What exists:** three code paths render profile, interest choice and a notice/visibility step (`OnboardingFlow.tsx`); profile can omit campus, interests require 1–5, visibility starts restricted. `AgeConsentGate.tsx` says intended ages 17–20 but expressly does not verify age or eligibility.
- **Likely reaction:** “Why do I have to fill this in before I know what the app looks like?” The local flavour is stronger when it is natural, not a pile of warnings. Private-by-default controls are a positive trust choice.
- **Specific friction:** skipping campus is offered, while some campus-dependent features cannot work without it; the product needs to say *which* and let someone make a meaningful choice. No age/guardian verification or legally approved child consent is established. A preference cannot substitute for eligibility verification. Compare the source language about discoverability with actual server authorization before making any promise.
- **Fix:** explain “Add a campus to use your campus feed and connections; this does not verify membership.” Show a clear route to add it later. Allow low-risk deferred profile fields if server contracts permit; do not skip required legal consent. Test resume/back/catalog failure and accessibility. Agree actual age audience and safeguarding model with the owner/counsel before live use.

### 3. Home / feed

- **What exists:** approved campus text and poll feed, a composer, reactions, status messages, retryable drafts; posts default to pending and are visible to others only when approved (`20261129000600_day9_safe_ugc.sql`, `FeedScreen.tsx`). Media and replies are explicitly paused.
- **Likely reaction:** “I posted… where did it go? Why is everyone called Campus community? What can I do besides tap Support?” If the feed is empty or review takes an unknown amount of time, there is little reason to return.
- **Specific friction:** `FeedPostCard.tsx` uses generic author text for every post, hides social identity and says a saved reaction cannot be toggled off. The generic label may be deliberate privacy design, so do **not** expose author identity without a separate safety review. Repeated banners about what is paused compete with actual content. More importantly, the checked-in post-moderation RPC is service-role-only and the current report queue is not a complete ordinary post publishing workflow.
- **Fix:** do not auto-approve. Until staffing and safe publishing are real, call submissions private/pending and offer a clear personal status and honest no-SLA explanation. For a future staffed pilot, create an audited, role-gated review queue and an approved publishing policy; test revocation, denial and concurrent actions. If reversible reactions are adopted, design an authorized idempotent toggle and clear feedback first. Use an honest empty state that explains the next meaningful safe action, not fake activity.

### 4. Discover and groups

- **What exists:** campus and interest filters, a group grid, A–Z sorting, load-more and report controls (`DiscoverScreen.tsx`, `DiscoverVisuals.tsx`).
- **Likely reaction:** “What do these groups actually do? Are they active, and can I join?” A catalogue can look useful but feel like a directory rather than a living community.
- **Specific friction:** the UI says “One campus at a time” but includes “All campuses,” while feed/connections describe campus enforcement. This may represent different backend policies; don't assert a leak without testing. The visible group card here has report but no evident join action. This review does not establish that group joins are implemented end-to-end or independently blocked at the DB.
- **Fix:** align campus filter labels with the owner-approved policy and server results; default to one campus if separation is required. For each group show truthful purpose and what joining actually unlocks. Build a join button only after server-authorized, tested membership and safety operations exist. Keep group membership off if the endpoint or moderation is not proven.

### 5. Mukwanos / connections

- **What exists:** candidates, sent/incoming/accepted requests, retry/loading/empty states and separate report and block controls (`MukwanosScreen.tsx`).
- **Likely reaction:** “Who are these people, why am I seeing them, and what does accepting do if chat is unavailable?” The word Mukwanos gives local personality but needs a short translation/explanation for newcomers.
- **Fix:** call it “Mukwanos · connections” consistently; explain who may see whom and what acceptance unlocks **now**, not a future chat promise. Give empty-state guidance that depends on privacy/campus choices. Confirm blocked-pair, suspension, consent, eligibility and retry behavior using two synthetic accounts and real backend tests before enabling. Keep report and block separate and easy to find without forcing a report.

### 6. Chats

- **What exists:** `ChatScreen.tsx` only allows demo chat when the mode and session are demo; runtime uses `DisabledChatRepository` for Supabase. A permanent bottom tab remains visible and says messaging is unavailable.
- **Likely reaction:** “The app says social and has a chat tab, but I can't chat.” The synthetic experience is not evidence that real messaging works.
- **Fix:** preserve the disabled real backend. For a pilot that excludes chat, remove the tab for live users or provide a clearly labelled locked preview with a useful action back to connections. Don't give an opening date. Re-enable only after a separate Realtime/third-party access, block-after-subscription, reporting, retention and safety threat model and human approval.

### 7. My Space, settings and notices

- **What exists:** profile overview, edit/settings, privacy labels, “What's new,” local milestones, sign-out, safety and deletion routes. `ProfileOverviewScreen.tsx` states public profile browsing is unavailable; its notice subtitle and unread badge are demo-specific. `app/(tabs)/my-space.tsx` fetches unread count only in demo, while a Supabase notices repository and notification route exist.
- **Likely reaction:** “This looks neat, but is it my actual social profile? Why are notices unavailable if a notice screen exists?” The phrase “allow-listed profile details” is developer language. More profile badges do not solve lack of genuine interaction.
- **Fix:** use plain copy such as “Only the details listed here are shown.” Make privacy summaries truthful for each surface. Reconcile real notice capability and copy using end-to-end tests; show counts only for events actually supported. Don't fake a badge. Finish password recovery and a verifiable deletion pathway; make external support available before real users.

### 8. Report, block and moderation

- **What exists:** `ReportSheet.tsx` explains that the service is not an emergency service and cannot promise a response; `BlockConfirmation.tsx` offers a separate block dialog in connections. Post reporting can optionally block; a distinct point-of-use standalone block is not established for feed/discovery. The moderation queue warns it may show only the first 50, without pagination.
- **Likely reaction:** “If someone bothers me, can I stop seeing them immediately, and does anyone actually read my report?” A good-looking safety screen without an accountable human is a false reassurance.
- **Fix:** put clearly distinct report and block actions wherever a person can encounter another person; confirm the actual target and server enforcement. Build cursor pagination with audit and role-revocation tests, demonstrate >50 synthetic reports and operational handoff. Staff the queue and a verified contact before opening. Child-exploitation escalation and evidence handling need counsel-approved local procedures; don't invent contacts or claim coverage.

## Design / accessibility critique

**Strengths in source:** consistent color, spacing and type tokens; common Button/TextField; visible titles and named accessibility roles; loading/retry/empty states across several screens; safe-area and reduced-motion utilities; clear privacy-first intentions. These are implementation signs, not verified accessibility outcomes.

**Risks to test, not assumed failures:**
1. Purple/light-grey text, disabled controls and small 11–12px labels need measured contrast and text-scaling checks; code tokens alone do not establish WCAG compliance.
2. Five tabs on small screens plus verbose banners/cards may bury actual social content. Check 320px/large font and keyboard/screen-reader focus; show the main action earlier and reduce repetitive explanatory cards.
3. Test every icon-only flag, back, filter and modal for accessible names, focus order/return, keyboard operation and adequate touch targets. Labelled source examples do not prove all controls work on web or TalkBack.
4. Test long names, Luganda/English text, slow connections, keyboard overlap, offline retries and loading shifts; empty state should explain a safe next step, not imply activity that does not exist.
5. Don't import web-only checklist rules mechanically into native UI; verify native equivalents and screen-reader output on actual devices.

## Cheapest sensible roadmap

| Priority | Work | Cost reality / done when |
|---|---|---|
| P0 | Keep real signup and unsafe features closed. Establish safety lead, moderators, monitored channel, local counsel and owner decisions. Resolve deletion race/retries, account recovery, backups and RLS. | Hosting can be free-tier; reliable human coverage, legal review and incident response are not free. No real student data until approved. |
| P1 | Decide one audience/campus and one core loop: a safe, staffed way to discover useful local communities and see genuinely approved campus posts. Build an audited publishing workflow, pagination and >50 report testing; no auto-approval. | Small scope saves work but still requires staff. Validate with consenting synthetic walkthroughs first. |
| P2 | Fix misleading closed signup, feature availability, campus copy and live notice inconsistencies; reduce inactive tabs and repeated “paused” UI. Keep demo explicitly synthetic. | Mostly existing components; add unit + synthetic E2E tests. |
| P3 | Run five moderated, consented usability sessions once appropriate approvals and safe test accounts exist; task: sign in, choose privacy, find a group, submit a post, find report/block, recover access. Record success, time, confusion and confidence. | No fabricated users or review metrics. Real participants require appropriate consent and safeguarding; use synthetic data. |
| P4 | Only after the core loop works: evaluate photos, replies or chat separately against youth safety, moderation workload, cost and privacy. | Each feature adds operational/storage/bandwidth cost. Free tiers can change or suspend; verify current quotas and billing before deployment. |

**Free tools:** existing unit tests, GitHub Actions within current account quotas, local Supabase with Docker, browser devtools/accessibility inspection, Android emulator and a physical phone when available. These are not substitutes for a staffed moderation service, counsel, real devices or independent user research.

## Grill the plan: decisions that cannot honestly be assumed

1. **Audience:** Is this a school-specific pilot with minors or an adult-only closed test? Who has authority to approve it? Recommendation: synthetic-only until written safeguarding and eligibility decisions are complete.
2. **Campus:** Are communities strictly campus-only, and what should a user with no campus be able to see? Recommendation: preserve separation and close campus-dependent flows until tested.
3. **First-week reason to return:** What actual, permitted campus value can be maintained by named people at least during stated coverage? Recommendation: one genuinely useful, human-reviewed group/feed rather than five empty features.
4. **Who reviews and when:** Who is the safeguarding lead, backup and trained reviewer, and what happens with no coverage or a child-exploitation report? Recommendation: close real intake when staffing and escalation are absent; do not promise an SLA.
5. **Safety, recovery and retention:** Who approves age/guardian handling, deletion, evidence/backup retention, incident procedures, verified support and appeal contact? Recommendation: written decisions before real data.
6. **Distribution:** Who owns the Android package and original signing key, Play account and web project? Recommendation: synthetic preview only until signing, support and release sign-offs are verified.

## Evidence and limits

- `npm ci`: succeeded, 1,250 packages; npm reported 11 moderate issues across the installed dependency graph. `npm audit --omit=dev --json`: 3 moderate entries (`expo`, `@expo/fingerprint`, `minimatch`); npm's suggested Expo version is a major-version change and not automatically safe. Review advisory reachability and compatible fixes, don't run `npm audit fix --force` blindly.
- Expo dev server started in synthetic demo mode; browser automation failed before opening the page due to missing system libraries. No browser/device navigation evidence.
- Previously recorded mobile check: 50 suites / 299 tests passed; these are component/unit tests, not this review's device test. Full pgTAP and hosted staging still have no passing current evidence; CI pgTAP previously failed.
- Forced synthetic APK run [46933628304](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46933628304) completed successfully; artifact `ChapChap-v0.1.0-UNVERIFIED-synthetic-preview-0cb7a4b.apk` expires 2026-12-16 18:01 UTC. It bypassed quality/RLS checks and uses debug signing; do not infer real-user readiness or demo-login accessibility from the build succeeding.
- GitHub skill references: [Vercel web-design guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines), [webapp-testing](https://github.com/anthropics/skills/tree/main/skills/webapp-testing), [grill-me](https://github.com/mattpocock/skills/tree/main/skills/productivity/grill-me). Other named skills were not identified or run.
