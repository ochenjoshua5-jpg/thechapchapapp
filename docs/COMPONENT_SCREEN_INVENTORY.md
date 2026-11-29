# ChapChap component-to-screen reference inventory

Audit date: 2026-11-29
Source: Google Drive folder `chapchapreq` (`ChapChapreq`), folder ID `1b8UzRPZeeiBfIB9gjtbP5nZb76xfzhpz`.
Drive URL: https://drive.google.com/drive/folders/1b8UzRPZeeiBfIB9gjtbP5nZb76xfzhpz
Asset count: **44 PNG files**. Names below are copied exactly as Drive reports them; preserve the source names, including existing spelling and spaces.

The PNGs are visual references for responsive, accessible components—not production screen backgrounds. Build real UI. Product decisions remain subject to `docs/DECISIONS.md`; romantic/teen features shown in a reference must stay disabled in the current safe pilot.

## 1. Brand, design tokens and app shell — 8 files

| Exact PNG filename | Component/screen use | Implementation notes |
|---|---|---|
| `icon.png` | App icon/brand reference | Use only as the source logo mark if its image is suitable; do not use it as a substitute for app navigation. |
| `screen sample.png` | Visual sample, tokens and typography | Extract only values actually legible in the source; avoid guessing unspecified tokens. |
| `components.png` | Shared component library | Build typed reusable controls, cards and labels; preserve focus, disabled, error and accessible states. |
| `nav settings.png` | Five-tab bottom navigation | Tabs: Home, Discover, Mukwanos, Chats, My Space; maintain accessible labels, active state and safe-area layout. |
| `cards library.png` | Reusable card variants | Use real component variants and documented spacing/radii. |
| `empty slot fix.png` | Empty-content treatment | No blank screens or broken-image indicators; include action and retry where appropriate. |
| `feedback system.png` | Toasts/loading/feedback states | Confirm success in text/state as well as motion; provide error and retry. |
| `screen mpa.png` | Route map / information architecture | Reconcile all routes with the five-tab shell and canonical onboarding flow. |

## 2. Signup and onboarding — 9 files

| Exact PNG filename | Component/screen use | Implementation notes |
|---|---|---|
| `splash .png` | Welcome/splash | Preserve the space before `.png` in the source name. Keep animation brief and skippable/respect Reduce Motion. |
| `sign in 1.png` | Auth method / sign-in entry | Prefer no-cost local test account flow during staging; do not imply SMS delivery is configured. |
| `sign in 2.png` | Credential/phone-entry step | If the original shows phone/OTP, keep delivery disabled until an approved free provider exists; never fake production verification. |
| `sign in 3.png` | OTP/confirmation step | Provide accessible code entry, error/resend states, and a non-paid local test path only in development. |
| `compus selection.png` | Campus selection | Exact typo preserved. Seed options: Bweyogerere, Namugongo, Lugazi; do not invent additional campuses. |
| `age verification.png` | Age/consent checkpoint | Do not store/display exact DOB in public profile. Requires legal/guardian-consent review before real student use. |
| `set up face.png` | Profile/avatar setup | Use a synthetic placeholder by default; no actual pupil photos in seed data. |
| `remaining join in screens.png` | Onboarding continuation/profile fields | Review canonical step order because reference numbering is inconsistent; avoid collecting unnecessary sensitive data. |
| `congrats.png` | Onboarding completion | Completion must reflect persisted server/demo state, not animation alone. |

## 3. Discover and community profile cards — 9 files

| Exact PNG filename | Component/screen use | Implementation notes |
|---|---|---|
| `discover.png` | Primary Discover screen | The signature experience; group/interest/community discovery in the safe pilot. |
| `dicover app.png` | Discover variation | Exact source spelling preserved; use to compare layout and card hierarchy. |
| `discover them.png` | Discover/person-card reference | Person-card behavior is synthetic-demo-only; do not enable teen romantic discovery. |
| `brina .png` | Example profile/card | Exact space preserved; use fictional, non-identifiable sample data only. |
| `homee.png` | Discovery/profile or home-card variant | Confirm actual visual role in the PNG before implementing. |
| `screen.png` | Discover/card state reference | Confirm actual state in the image; no assumptions from generic filename. |
| `swipe left.png` | Swipe/motion reference | Do not connect gesture to a romantic endpoint in teen mode. Reuse visual movement for safe community cards only if it remains clear. |
| `swipe right.png` | Swipe/motion reference | Synthetic-only prototype behind server-side feature gate; reduced-motion and keyboard/tap alternatives. |
| `compass hub.png` | Campus/community hub | Use for campus groups, interests and approved community content; no precise location. |

## 4. Home feed and campus content — 9 files

| Exact PNG filename | Component/screen use | Implementation notes |
|---|---|---|
| `home.png` | Main feed | Paginated approved posts only; clear loading/empty/error/offline states. |
| `new post.png` | Post composer | Validate length/content; show pending/rejected/failed states; user media disabled by default. |
| `drop smth.png` | Composer entry/action | Build as a real accessible action; avoid accidental post submission. |
| `posting story.png` | Story creation reference | Stories/replies remain gated until moderation and private storage are staffed/tested. |
| `plan.png` | Poll/daily question or planning card | Implement only the PRD-confirmed behavior; poll votes must be server-validated/idempotent. |
| `special cards.png` | Poll/highlight/special card patterns | No “Hot Profile” or popularity scoring in teen mode. |
| `highligts.png` | Highlights | Exact spelling preserved; require approved content and a defined owner. |
| `notify me.png` | Notification preference/action reference | Private in-app preferences remain optional and default off; no paid push service or background delivery. |
| `what s new.png` | Updates/announcement notification | Day 13 adds generic, on-device demo notices and a private unread count in My Space; no sender/message/report details. |

## 5. Chat — 3 files

| Exact PNG filename | Component/screen use | Implementation notes |
|---|---|---|
| `chats.png` | Chat list/inbox | Day 13 list/search/unread state is synthetic-demo-only; it contains accepted Mukwanos only, not a public stranger-DM path. |
| `empty chat.png` | Empty conversation list | Day 13 empty state links to Mukwanos; no accepted connection means no thread or new-chat action. |
| `active chat.png` | Conversation/message thread | Demo text thread checks accepted connection, fixed membership and blocks; sending/retry is idempotent. No calls, location, attachments or unsupported encryption claims. |

## 6. My Space, profile, settings and safety — 6 files

| Exact PNG filename | Component/screen use | Implementation notes |
|---|---|---|
| `my space .png` | My Space/profile overview | Exact space before `.png` preserved; show only allow-listed profile fields. |
| `your space.png` | Profile/settings route | User owns edits; privacy defaults restricted. |
| `profile views.png` | Visitor tracking reference | Disable for the teen pilot; do not collect or display public visitor history. |
| `settings for you.png` | Settings/privacy | Include privacy and account actions; no hidden tracking toggle. |
| `badge screen.png` | Badges/achievements | Private, non-competitive badges only; no ranking or popularity scores. |
| `safety system.png` | Safety Centre/report/block | Report/block must work at the point of use. Do not promise a response SLA without a staffed process. |

## Visual facts recorded from the references

- Five-tab IA: Home, Discover, Mukwanos, Chats, My Space.
- Purple active-navigation treatment; shared component/token patterns; separate darker discovery/onboarding and lighter feed/profile surfaces.
- Previously reviewed references indicate a roughly 64dp navigation-bar reference, 48dp minimum touch targets and 24dp icon references. Treat these as responsive design targets, not fixed screenshot dimensions.
- A 360dp baseline is a useful comparison viewport. Test smaller devices, text scaling, safe areas, keyboard and screen readers.
- The explicitly recorded primary purple is `#7957FF`; only use other exact colors/type values when they are verified from the actual PNG/Figma/source token.
- Onboarding step numbering is inconsistent across references; establish one canonical flow after the actual PRD v3 is supplied.

## Source access and implementation handoff

The Drive folder is accessible, but the PNGs are not checked into this repository. Use the provided Drive folder or export just the required assets into a local reference-only directory. Do not add all screenshots to the app bundle by default, do not flatten screenshots into production screens, and do not treat filenames as proof of behavior. The PRD v3 remains missing; update this inventory only after comparing it with the actual PRD and the image contents.
