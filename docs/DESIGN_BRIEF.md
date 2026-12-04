# ChapChap design brief — source audit, not an implementation

## Scope and evidence

Audited the current working tree, not the requested alternative branch: Arena fixes this session to `arena/1c0e6fbb-thechapchapapp`. The tree has pre-existing local edits, including web configuration, that were not changed by this audit. This brief is the only file written in this step; no code, tests, builds, installs or deployment were run. Route/component inventory and observations come from source inspection. **No rendered walkthrough, measurements, screenshots, actual teen research, keyboard, TalkBack/VoiceOver or real-device tests were performed.** “Check” means unverified, not a confirmed defect. 48dp refers to actual interactive hit areas, not icon/checkbox decoration. This is a design brief, not release approval.

Priority: **P0** safety, access or misleading capability; **P1** primary task/keyboard/accessibility; **P2** visual consistency and polish. No product capability should be enabled merely to meet a design rule.

## Audience and context

ADR-001 proposes a 17–20 school-community audience, including minors, but eligibility, legal/safeguarding sign-off and school affiliation are not established; use synthetic, non-identifiable content until approved. Design for teenage students in Uganda, potentially on small Android screens and intermittent connections, without assuming any one language, phone, literacy level or lived experience. Be warm, plain and respectful; don't fake popularity, urgency or promises of moderation. “Mukwanos” can remain as local identity if paired with “connections” and validated with users. Preserve campus boundaries, consent and server authorization.

## Proposed tokens (not yet implemented)

- **Palette:** neutral surface `#FFFFFF`, background `#F8F7FC`, divider `#E4DFEB`; primary text `#211D2A`, secondary `#595463`; accent `#5635B5`; destructive/warning `#B63252` on an appropriate contrast-tested surface. Target 60/30/10 as a visual heuristic, **not** a measurable accessibility guarantee. Red only for actual destructive actions or danger; keep neutral states neutral. Test every foreground/background pair and disabled/focus states.
- **Typography:** one cross-platform system sans family (do not introduce a paid font), four base sizes 12, 14, 16, 24sp, regular 400 and semibold 600 only; support dynamic text scaling. Minimum readable size/contrast and hierarchy must be device tested; numbers are proposals, not a ban on accessible scaling.
- **Spacing:** 8, 12, 16, 24, 32, 48dp only for layout; retain platform hairline borders and required safe-area insets rather than rounding system values. 12 is included by explicit request even though it is not a multiple of eight.
- **Radii:** 8dp small, 12dp controls, 16dp surfaces, fully rounded chips only where useful. One surface layer per content section; remove unnecessary nested decorative cards. **Shadow:** default none, one subtle elevation for modal boundaries only; no gradients, glows, or glass panels.
- **Motion:** immediate feedback or a short 150ms opacity transition; reduced motion disables shimmer and result animations, and unknown preference defaults to reduced. Avoid movement that carries essential meaning.
- **Controls:** at least 48×48dp actual interactive area; accessible name, state, focus and keyboard activation. Buttons visible within lower third where feasible, without covering content, screen-reader focus or keyboard. Respect device safe areas; do not force a fixed bottom action over a long form.
- Current source uses more sizes/weights, 2/4/20/40 spacing, glow views (`auth/WelcomeFlow.tsx`) and `glassSurface`/artwork orbs (`DiscoverVisuals.tsx`); these are discrepancies, not visual measurements. A limited literal scan found no selected common emoji; this does **not** prove no emoji anywhere. Check Unicode across strings, data, remote content and artwork; hearts/checkmarks (`FeedPostCard`, `ReportSheet`, onboarding) are symbols, not necessarily emoji—use accessible icons if required by final policy.

## Complete route inventory

| Route/file | Purpose / rendered component |
|---|---|
| `app/_layout.tsx` | Root providers, stack and error boundary; not a distinct screen. |
| `app/+html.tsx` | Web HTML shell; not a screen. |
| `app/+not-found.tsx` | Unmatched-route fallback (`AppShell`, `EmptyState`). |
| `app/index.tsx` `/` | Session restore → `AuthLoadingView`, `WelcomeFlow` or `OnboardingAccessGate`. |
| `app/onboarding.tsx` `/onboarding` | Protected `OnboardingFlow`. |
| `app/auth/_layout.tsx` | Auth stack, loading/redirect guard. |
| `app/auth/method.tsx` `/auth/method` | `AuthMethodPicker`. |
| `app/auth/sign-in.tsx` `/auth/sign-in` | `EmailAuthScreen` sign-in. |
| `app/auth/sign-up.tsx` `/auth/sign-up` | `EmailAuthScreen` sign-up, subject to configuration. |
| `app/(tabs)/_layout.tsx` | Protected five-tab navigation and onboarding guard. |
| `app/(tabs)/index.tsx` | Home / `FeedScreen` (group index route). |
| `app/(tabs)/discover.tsx` `/discover` | `DiscoverScreen`. |
| `app/(tabs)/mukwanos.tsx` `/mukwanos` | `MukwanosScreen`. |
| `app/(tabs)/chats.tsx` `/chats` | `ChatScreen`; real backend chat disabled. |
| `app/(tabs)/my-space.tsx` `/my-space` | `ProfileOverviewScreen`. |
| `app/profile/_layout.tsx` | Protected profile stack and onboarding guard. |
| `app/profile/edit.tsx` `/profile/edit` | `EditProfileScreen`. |
| `app/profile/settings.tsx` `/profile/settings` | `SettingsScreen`. |
| `app/profile/notifications.tsx` `/profile/notifications` | `NotificationsScreen`. |
| `app/profile/safety.tsx` `/profile/safety` | `SafetyCentre`. |
| `app/profile/moderation.tsx` `/profile/moderation` | `ModerationQueue`, server role-gated. |
| `app/profile/delete-account.tsx` `/profile/delete-account` | `DeleteAccountScreen`. |

Expo group-route aliases/deep-link resolution and web rewrites require actual export/hosting verification. These are files, not a claim every path is accessible under every mode.

## Screen and modal audit: goals, actions and ranked changes

| Screen / source | User goal → main action | Findings and action |
|---|---|---|
| Welcome (`auth/WelcomeFlow`) | Understand app → Join or sign in | **P1:** remove two explicit glow orbs and give one concrete, truthful value statement; keep sign-in/session behavior. Check lower-third placement, safe area and overflow at large text. Restore failure/retry exists; empty state not applicable. |
| Session restore (`auth/AuthLoadingView`, root/guards) | Resume session → wait/retry if available | **P1:** verify loading is announced and timeout/recovery is understandable; ensure errors are surfaced at the actual guard. No empty state required. Do not change session logic. |
| Auth method (`auth/AuthMethodPicker`) | Choose how to join → email or allowed demo | **P0:** text says account creation unavailable yet Join link still appears; remove misleading navigation when closed, without enabling signup. **P1:** replace technical “Supabase” copy with plain status; check names, 48dp and layout. Demo button remains development-only. |
| Sign-in (`auth/EmailAuthScreen`) | Return to account → enter email/password, sign in | **P1:** check labels/password reveal target, inline error association, focus and keyboard on small phones. Loading, errors and reset-request copy exist; complete password recovery is not established—do not promise it. |
| Sign-up (`auth/EmailAuthScreen`) | Create account → enter credentials | **P0:** closed until approved; make disabled reason clear, do not relax server flags. **P1:** confirmation and form error states need real backend/device tests; keyboard and target sizes unverified. |
| Onboarding profile (`onboarding/ProfileSetup`, `OnboardingPage`) | Set a name and optional campus → continue | **P1:** explain which features need campus and that choice is not verification; check input keyboard and scroll. `OnboardingPage` has `ScrollView`/safe area but no explicit keyboard-avoiding wrapper: focused-field visibility unverified. Check radio targets, focus, errors and disabled/loading state. |
| Onboarding interests (`InterestPicker`) | Select 1–5 interests → continue | **P1:** catalog-empty retry and disabled/selection states exist; check max-five feedback, names and 48dp chips on phone and web. Reduce explanatory copy without removing privacy detail. |
| Onboarding notice / consent (`AgeConsentGate`) | Understand notice and choose visibility → agree/continue | **P0:** explicitly states age is not checked; preserve that honesty and consent/security behavior. **P1:** check checkbox/switch hit area, screen-reader state, large-text and error focus. Do not replace legal wording without review. |
| Optional/legacy onboarding (`CampusSelect`, `PrivacySetup`, `WelcomeComplete`) | Pick campus, choose privacy, finish → continue | `OnboardingFlow` currently renders profile/interests/guidelines, so these components are not proven reachable; preserve them in inventory. **P1:** check labels, targets, keyboard and truthfulness before any reuse; no invented school verification. Welcome includes checkmark glyphs; verify no emoji presentation. |
| Onboarding access (`OnboardingAccessGate`, `OnboardingFlow`) | Restore progress → enter app or retry | **P1:** error/retry/loading paths exist; verify background/slow-network recovery and accessible announcements. Do not bypass authorization or consent. |
| Home/feed (`feed/FeedScreen`, `FeedList`, `FeedPostCard`, `PollCard`, `DailyQuestionCard`) | See approved campus posts/polls → read, support, vote or create | **P0:** honest pending-review status; live publishing/moderation remains operationally unproven. **P1:** generic “Campus community” author and paused-feature notices can obscure the primary task; don't reveal identity without privacy review. `FeedPostCard` report is named and uses 48dp token + hitSlop; actual tap area must be tested. Check poll option state, empty/loading/error, target overlap and long text. Replace heart glyphs only if shown as emoji; no behavior change. |
| Create post/poll (`feed/PostComposerSheet`) | Draft and submit → submit or save/retry | **P1:** keyboard-avoiding modal exists but prove focused fields stay visible with keyboard, safe insets and large fonts; check close and option targets. Preserve draft/retry and pending semantics; no auto-approval/media enablement. |
| Discover (`DiscoverScreen`, `DiscoverVisuals`) | Find a campus interest group → filter/explore/report | **P1:** “one campus at a time” versus “All campuses” is ambiguous; align copy with actual server rules, not a visual filter pretending to enforce privacy. Remove glass/orbs/nested card decoration; keep truthful empty/retry/load-more. Sample moments are demo-only after current change; do not represent them as real data. Check chips, report targets, compact grid, text scaling and bottom action. Reduced-motion behavior exists, device verification pending. |
| Connections (`MukwanosScreen`) | Find/accept trusted connections → request, accept/decline | **P1:** pair unfamiliar term with “connections”; explain what accepting actually enables, with chat currently off. Check candidate/action density, each separate report/block label, 48dp, loading/error/empty and bidirectional block behavior. No privacy/authorization changes. |
| Chats (`chat/ChatScreen`, `ChatConversationView`, `ChatComposer`, `ChatListRow`, `MessageBubble`) | Find or send a message → open conversation or go to connections | **P0:** non-demo chat is disabled; preserve that restriction. Clarify unavailable state instead of implying messaging is live. **P1:** demo-only conversation/composer keyboard avoidance exists but needs real-device validation; check send/back/report controls, error/empty/scroll and keyboard. No enabling chat. |
| My Space (`profile/ProfileOverviewScreen`) | View/edit own profile, notices/settings → edit or settings | **P1:** replace “allow-listed profile details” with human language; live notice description/badge is demo-specific and needs capability parity checks. Loading/error/empty exist. Test identity card nesting, lower-third primary action, labels, sign-out and long names. |
| Edit profile (`profile/EditProfileScreen`, `ProfileScreenFrame`) | Update own profile → save | **P1:** use plain labels and visible field-specific validation; preserve privacy rules. Frame has keyboard-avoiding view, but focused-field visibility, safe insets, unsaved changes and 48dp chips remain unverified. Loading/error states need walkthrough. |
| Settings (`profile/SettingsScreen`) | Control visibility and account → save/change setting | **P1:** state clearly what each setting affects now and what is not implemented; verify switches' labels/state/48dp and feedback on save/error. No promise that a client toggle enforces privacy. |
| Notices (`notifications/NotificationsScreen`) | Read and open own notices → open/mark read | **P1:** only show event types supported in the active backend; verify unread label, filtering, empty/loading/error and navigation. Avoid fabricated notification content or encouraging unsupported chat. |
| Safety centre (`safety/SafetyCentre`) | See safety options/report status and manage blocks → choose action | **P0:** preserve privacy, warning, authorization and honest no-response-time copy. **P1:** audit every control name/target and focus, error/empty states; simplify nested surfaces only after safety review. Do not imply staffed coverage. |
| Report (`safety/ReportSheet`) | Report a target, optionally block → submit | **P0:** preserve distinct report/block choice, no emergency-service/no SLA warnings, private evidence and confirmation. **P1:** close control uses 48dp token and has a label; block row/checkbox and modal focus need measurement. `KeyboardAvoidingView` and safe bottom inset exist but aren't proof. `capabilityRow` has minHeight 42 but is not established as interactive; do not label it a failed target without measuring. |
| Block (`safety/BlockConfirmation`) | Stop contact → confirm block | **P0:** retain confirmation, block semantics and recovery/error feedback; no requirement to report. **P1:** labelled close uses 48dp token; test actual touch area, screen-reader focus return and reduced motion. |
| Moderation (`safety/ModerationQueue`) | Authorized reviewer inspects/acts → inspect and confirm decision | **P0:** queue warns first 50 only, so cannot reliably represent all reports; pagination, access revocation and human coverage are operational blockers, not merely visual tasks. Preserve audited server role gating and confirmation. **P1:** verify error/loading/empty and screen-reader labels; check long evidence and responsive layout. |
| Delete account (`profile/DeleteAccountScreen`) | Understand and request deletion → confirm/delete | **P0:** preserve irreversible confirmation and honest failure messaging; storage race, retries and external request pathway unverified. **P1:** test keyboard/checkbox/button hit area, large text, error state and safe area; never claim all data is deleted until proven. |
| Not found (`app/+not-found`) | Recover from wrong link → return to app | **P1:** verify fallback contains a clear navigation action, accessible heading and safe areas; if absent add a real link, not a dead end. |
| Coming soon (`ComingSoonScreen`) | Understand unavailable feature → return | Reachability not established. **P1:** if used, provide explicit next action and reason without a promised date; verify back target/name and safe area. |

## Component inventory (complete source files under `src/components`, excluding tests)

These are building blocks, not all independent screens; inspect them together with their parent flows. Screen names are detailed above.

- Shared: `AppShell.tsx`, `BackendModeBanner.tsx`, `Button.tsx`, `CampusPill.tsx`, `ChapHeader.tsx`, `ComingSoonScreen.tsx`, `DiscoverScreen.tsx`, `DiscoverVisuals.tsx`, `EmptyState.tsx`, `InterestChip.tsx`, `LoadingIndicator.tsx`, `MukwanosScreen.tsx`, `OfflineBanner.tsx`, `SafeArtworkImage.tsx`, `Skeleton.tsx`, `TextField.tsx`, `Toast.tsx`, `index.ts`.
- Auth: `auth/AuthLayout.tsx`, `auth/AuthLoadingView.tsx`, `auth/AuthMethodPicker.tsx`, `auth/EmailAuthScreen.tsx`, `auth/WelcomeFlow.tsx`.
- Chat: `chat/ChatComposer.tsx`, `chat/ChatConversationView.tsx`, `chat/ChatListRow.tsx`, `chat/ChatScreen.tsx`, `chat/MessageBubble.tsx`.
- Feed: `feed/DailyQuestionCard.tsx`, `feed/FeedList.tsx`, `feed/FeedPostCard.tsx`, `feed/FeedScreen.tsx`, `feed/PollCard.tsx`, `feed/PostComposerSheet.tsx`; nonvisual helpers `feed/feedFailure.ts`, `feed/types.ts`, `feed/usePostActions.ts`.
- Notifications: `notifications/NotificationsScreen.tsx`.
- Onboarding: `onboarding/AgeConsentGate.tsx`, `onboarding/CampusSelect.tsx`, `onboarding/InterestPicker.tsx`, `onboarding/OnboardingAccessGate.tsx`, `onboarding/OnboardingFlow.tsx`, `onboarding/OnboardingPage.tsx`, `onboarding/PrivacySetup.tsx`, `onboarding/ProfileSetup.tsx`, `onboarding/WelcomeComplete.tsx`.
- Profile: `profile/DeleteAccountScreen.tsx`, `profile/EditProfileScreen.tsx`, `profile/ProfileOverviewScreen.tsx`, `profile/ProfilePrimitives.tsx`, `profile/ProfileScreenFrame.tsx`, `profile/SettingsScreen.tsx`.
- Safety: `safety/BlockConfirmation.tsx`, `safety/ModerationQueue.tsx`, `safety/ReportSheet.tsx`, `safety/SafetyCentre.tsx`.

Shared audit: `Button` uses a 48dp minimum token and derives labels from text; icon-only callers still need explicit names. `TextField` labels and errors, `ChapHeader` back/action controls, `InterestChip`/`CampusPill`, tab navigation and every custom `Pressable` need a real target/name/focus audit. `Skeleton` and Discover consult `useReducedMotion`; existing unit coverage is not equivalent to device verification. Loading, empty and error components exist, but not every parent state has been exercised.

## Keep unchanged in this step and preserve in any later redesign

- **Unchanged now:** all code, assets, route behavior and pre-existing edits; this brief is documentation only.
- **Preserve behavior:** authentication, consent, session/redirect logic, fail-closed signup and server controls; disabled live chat/media; report/block/suspension authorization, role checks, moderation audit and deletion confirmations. Safety and auth screens may later receive carefully reviewed accessibility/visual changes, but never change their meaning or remove warning text for brevity.
- **Next audit before coding:** walk every route on small and large Android devices, an iPhone and web with keyboard open/closed, 200% font scaling, TalkBack/VoiceOver, reduced motion and offline/loading/error/empty states. Record screenshots and 48dp bounding boxes for each interactive control, exact issues and test data; use synthetic accounts. Perform user research only with appropriate consent and safeguarding. Reconcile contrast and touch measurements before token adoption.
