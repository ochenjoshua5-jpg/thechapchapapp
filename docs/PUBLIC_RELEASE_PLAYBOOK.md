# ChapChap — Public Release Playbook (5-hour AI-agent sprint)

- Date prepared: 2026-12-01 UTC
- App: ChapChap (youth/student social discovery prototype, UGC feed, Discover, Community connections, Safety Centre)
- Stack: Expo SDK 58 / React Native 0.88 / expo-router / TypeScript; local-Supabase backend option; offline synthetic demo as shipped
- Branch at preparation: `arena/ea26e452-thechapchapapp` (PR #20 merged to `main@0e7ded6`)
- Companion docs: `docs/DAY14_STABILIZATION.md`, `docs/APK_PREVIEW_RELEASE.md`

---

## 0. Read this first — an honest scope box

### 0.1 What is verified today (not aspirations)

| Fact | Evidence |
|---|---|
| App builds and installs as a standalone Android APK | CI run `46585006603` (push) and PR check `46585011760` — both jobs SUCCESS; artifact `ChapChap-v0.1.0-preview-a68e2ab.apk`, 21,419,448 bytes, expires 2026-12-15 |
| Embedded-bundle security scan (no secrets in the APK) | `scripts/verify-standalone-apk.sh` PASSED in CI; Hermes-adjacency allow-list documented and narrow |
| Database migrations & RLS authorization | 8 migrations + 8 pgTAP suites green in CI (`quality-and-rls` job); 329/329 assertions offline against real pgTAP 1.3.4 |
| Unit/component tests | `npm run check` → 230/230 (43 suites) locally and in CI |
| New brand icon applied | commit `4149a37` — launcher icon, adaptive foreground/background/monochrome, splash and favicon all derived from the uploaded `icon.png` (1024×1024) |

### 0.2 What "public-ready in 5 hours" legitimately means

In 5 hours with a strong AI agent and you making a handful of account/legal decisions, you can reach:

- **Submission-ready**: signed release build, store listings drafted, Data Safety / IARC questionnaire answers prepared, privacy policy live at a URL, internal-testing track uploaded (Play), iOS build queued on App Store Connect (needs an Apple Developer account), release notes, monitoring wired, go/no-go checklist signed.
- **Not in 5 hours** (and no tool can do it): store review decisions, Apple/Google account provisioning, legal sign-off on a teen-facing privacy policy, an actually-staffed moderation operation, and a production backend with real age/school verification. Those are listed in Appendix C with owners.

Anyone — human or agent — claiming "fully operational public release tonight" without those is lying to you. This playbook gets ChapChap to the **front of the review queues with everything technically and legally in order**.

### 0.3 The 1.2-hour math, and how to fit 5 hours

5 blocks × 1.2h = **6.0 agent-hours**. Two honest ways to run it:

- **Parallel lanes (recommended)**: Lane A = Block 1 → Block 4 engineering; Lane B = Block 3 compliance/legal copy + Block 2 design art, starting after Block 1 gates. Elapsed ≈ **5.0–5.2h**.
- **Strict 5h wall-clock**: trim Block 5 to a 45-minute go/no-go + checklist sign-off and pre-answer the store forms from this document's drafts; elapsed = exactly **5.0h**.

Every block has a hard **exit gate**. If a gate fails, stop and fix before the next block — a polished store listing for a broken build is worthless.

### 0.4 Research basis (how the repositories were chosen)

- **Sector**: no mature open-source *teen-safe* app exists, so the anchors are the strongest adjacent ecosystems: decentralized social platforms, community/feed engines, messaging, OSINT/abuse tooling, and the best React Native/Expo app architectures. Each entry says what to steal from it.
- **Design**: open-source design systems, RN UI kits, icon families, motion, and design-token specs that can raise ChapChap's material quality without adding dependencies recklessly.
- Star counts are as of **2026-12-01** (via `gh search`); stars rank visibility, not merit. License matters more: every referenced project here is permissively licensed for *study*; do not copy code wholesale.

---

## 0.5 Master context for the AI agent (paste into every prompt)

> You are the release engineer for **ChapChap** (Expo SDK 58 / RN 0.88 / expo-router / TS). Repo: `ochenjoshua5-jpg/thechapchapapp`. Docs: `docs/DAY14_STABILIZATION.md`, `docs/APK_PREVIEW_RELEASE.md`. App config: `apps/mobile/app.json` (`ug.chapchap.preview`, version 0.1.0, targetSdk 36 / compileSdk 37). Theming: `apps/mobile/src/theme/tokens.ts` (verified palette `#7957FF` primary; auth canvas `#130D21`; accents teal `#2CE4CE` / coral `#FF889B` — the new brand icon tile is `#15031E`). Backend: synthetic offline demo by default; `EXPO_PUBLIC_BACKEND_MODE=demo | local-supabase`. **Known truth**: demo-only today, zero permissions requested, zero Supabase keys embedded (verified by CI scan), Safety Centre is not an operational moderation service, no real student data allowed yet. Never claim production-readiness; every claim must trace to a file, test, CI run, or URL. Prefer small, reviewable commits; keep `.github/workflows/` green; do not add dependencies without justification.

---

# Block 1 — Baseline, audit & release gate · 1.2h (Parallel with Block 2 start)

**Objective:** Establish a defensible release baseline; find blockers before any cosmetic work.

**Inputs:** repo `main@0e7ded6`; `npm run check`; CI workflow; `docs/APK_PREVIEW_RELEASE.md`.

**Agent tasks**
1. Run the full gate: `npm ci && npm run check` in `apps/mobile/`; `npx expo export --platform web` (demo mode); record raw outputs.
2. Produce a **release blocker list** with file paths: TODOs/FIXMEs/`any` casts; secrets/history scan (`git log -p | grep -iE 'sb_secret_|service_role|PRIVATE KEY'` scoped to source, not fixtures); `npm audit --omit=dev --audit-level=high`.
3. Verify runtime invariants in code: demo gate in `src/auth/config.ts` fails closed in release (`__DEV__=false`); release build has no test-only fixtures; haptics/reduced-motion honored.
4. Update `docs/PUBLIC_RELEASE_PLAYBOOK.md` results section with the audit outcome (real numbers only).

**Prompt 1.1 — audit**
```text
You are a senior release engineer. Audit /home/user/thechapchapapp for a public
release of the ChapChap Expo app. Produce docs/RELEASE_AUDIT.md with: (1) exact
commands you ran and their outputs (no paraphrasing), (2) a categorized blocker
list (SECURITY / CORRECTNESS / COMPLIANCE / POLISH / OUT-OF-SCOPE) each with
file:line and a one-line fix, (3) a dependency-risk table from `npm audit
--omit=dev`, (4) an explicit go/no-go recommendation. Do not change any code yet.
```

**Prompt 1.2 — invariant verification**
```text
For each runtime invariant below, paste the exact code slice proving it and a
yellow/green/red verdict with evidence: (a) release build cannot enable the demo
fixture unless EXPO_PUBLIC_ALLOW_PREVIEW_DEMO === "true" AND the value is baked
at build time; (b) no hosted Supabase URL or key is accepted by the client;
(c) service-role key appears only in supabase/functions/*, never in the app
bundle (grep for sb_secret_, service_role, PRIVATE KEY); (d) blockedPermissions
in app.json are all honored by the merged manifest — enumerate any permission
actually introduced by dependencies. Attach the grep commands you used.
```

**Prompt 1.3 — scope cut**
```text
From docs/RELEASE_AUDIT.md, propose the smallest scope that makes ChapChap a
safe public *preview* (not production-social): what ships in v0.2.0, what is
gated behind EXPERIMENTAL flags, and what is explicitly out. Justify each item
against the safety/compliance risk it carries. Output a single markdown table.
```

**Exit gate (blocking):** audit doc merged; zero SECURITY findings open; npm high-severity advisories either fixed or explicitly waived with written reason; CI green on the audit commit. Otherwise stop the sprint here.

**Timebox:** 1h12m. Overrun → cut Prompt 1.3 scope, never the audit.

---

# Block 2 — Design system extraction & human-made visual pass · 1.2h (starts in parallel with Block 1 end)

**Objective:** Make every screen feel *designed by a person with taste*, using ChapChap's own tokens — the antithesis of generic AI-slop UI.

**Reality anchors:** `apps/mobile/src/theme/tokens.ts` already defines the system; `authCanvas #130D21` matches the new brand `#15031E` tile — the icon, splash, and dark auth flow are now one visual family. The light surfaces still need the same rigor.

**Agent tasks**
1. **Token promotion pass**: move `provisional` colors/dimensions that appear in ≥2 screens into `verified`; flag the rest with `// TODO(PRD-v3)`. Export a `design-tokens.json` (DTCG format) for the store and future web work (reference: `design-tokens/community-group`).
2. **Surface audit** using the verified palette on every route (`(auth)`, tabs, Discover, Feed, Report sheet, Settings): enforce 8-pt grid, minimum contrast ≥ 4.5:1 body text (error `#FF7185` on white ≈ 3.0 — use for glyphs/large text only, or darken), one icon library at 24px, touch targets ≥ 48pt.
3. **Human-made sweep**: replace generic copy with specific campus copy (Makerere, Kyambogo, IUIU), delete lorem/template strings, enforce a single voice, vary layouts per section (no uniform thirds), keep generous whitespace, use real bundled photos (`assets/images/discover-*.jpg`), apply reanimated springs with reduced-motion fallbacks, add haptics on primary actions only.
4. **Store artwork**: generate from real states — feature graphic 1024×500, phone screenshots (1080×2400), adaptive icon preview circle/squircle check; see Block 3 for export requirements.

**Reference board (steal patterns, not code):** `wix/react-native-ui-lib` (layout primitives), `akveo/react-native-ui-kitten` (theming), `found-labs/react-native-reusables` (restraint & composition), `gluestack/gluestack-ui` (accessible primitives), `phosphor-icons/*` (icon family), `software-mansion/react-native-reanimated` (motion), `dohooo/react-native-reanimated-carousel` (Discover pager), `osdnk/react-native-reanimated-bottom-sheet` (report sheet), `DouyinFE/semi-design` (dense systems) — full table in Appendix B.

**Prompt 2.1 — token extraction**
```text
Read apps/mobile/src/theme/tokens.ts and every file under apps/mobile/src/theme.
Produce: (1) a single CSS-independent design-tokens.json (DTCG: color/dimension/
space/radius/elevation with $description) covering everything the app actually
uses; (2) a diff promoting used-provisional tokens to verified; (3) a list of
hard-coded hex/rgba literals in src/ that bypass tokens (file:line) with suggested
token replacements. No visual changes yet — tokens only.
```

**Prompt 2.2 — screen-by-screen visual audit**
```text
Create docs/VISUAL_AUDIT.md: for each route in apps/mobile/app (expo-router
file tree), record: current background/surface/text tokens, touch-target
violations (<48pt), contrast risks, one "what a human designer would change"
note, and a severity (P0 broken / P1 noticeable / P2 polish). Sort by severity.
Include before-screenshots via `npx expo export` + manual capture instructions
for the 6 key screens.
```

**Prompt 2.3 — human-made polish**
```text
Apply the P0/P1 findings only. Rules: (1) no new dependencies; (2) no gradient
backgrounds on light surfaces (one accent surface max); (3) type scale only —
no arbitrary font sizes; (4) copy: short, warm, Ugandan campus voice, no exclamation
marks overload, no "Welcome to ChapChap!" filler; (5) every destructive/irreversible
action gets a confirm sheet with the consequence spelled out; (6) empty states
teach the next action, not "Nothing here"; (7) honor expo-status-bar style dark
on light canvas. Commit as two commits: tokens, then screens. Then regenerate
demo export and diff the bundle size (report it).
```

**Prompt 2.4 — artwork**
```text
Using the uploaded brand icon (apps/mobile/assets/images/icon.png) and real
screen content, produce store-artwork plan in docs/STORE_ARTWORK.md: adaptive-icon
mask simulation on 5 launcher shapes, feature graphic (1024x500, headline,
brand gradient #7957FF→#15031E, no device mockups with fake system UI), and the
7 required screenshots (phone only; 24/28 aspect ratio for Play). Do NOT fabricate
ratings/awards/downloads in the artwork.
```

**Exit gate:** tokens merged; P0/P1 audit findings fixed; visual diff reviewed by a human on a real phone; splash/icon/favicon set consistent (done in `4149a37` — verify visually on-device).

**Timebox:** 1h12m. If overrunning, ship P0 fixes only; P2 never blocks.

---

# Block 3 — Compliance, privacy & store package · 1.2h (Lane B, parallel)

**Objective:** Everything Google Play/Apple require, answered with code-backed truth.

**Agent tasks**
1. **Privacy policy**: draft from the actual data flows (Supabase tables, no location/contacts/camera; analytics: none; auth: email/password local-only in preview, phone OTP planned but NOT implemented). Host it: enable GitHub Pages on this repo serving `/docs/privacy.md` exported as HTML, or a Gist — but a **stable public URL** is required (`https://ochenjoshua5-jpg.github.io/thechapchapapp/privacy.html`).
2. **Play Console — Data Safety**: data collected = account email, user-generated content, profile preferences; no location/contacts/mic/camera; encrypted in transit = yes (Supabase TLS + demo none); deletion = `supabase/functions/delete-my-account` exists (verify its auth + response contract); shared with third parties = none (Supabase is the processor). Keep answers in `docs/STORE_FORMS.md`.
3. **IARC content rating**: target age 13+; violence/sexual/substance content = none; user-to-user UGC = yes → requires moderation commitment → cite the Safety Centre report/block RPCs (migration `day12_safety_centre_authorization.test.sql`) and the UGC gates (`day9_ugc_authorization.test.sql`).
4. **Listing copy**: name "ChapChap — Find your campus crowd"; short description ≤80 chars; full description with honest demo disclosure; category: Social; tags: campus, Uganda, students.
5. **Signing**: create an upload keystore **once**, store it outside Git (Play App Signing enrolls and holds the app signing key); wire `eas build --platform android --profile production` or local `./gradlew bundleRelease`; never commit the keystore (check `.gitignore`).
6. **Target audience & families policy**: do NOT opt into Families-only; target 13+; disclose school-verification as "preview, not verified" until implemented server-side.

**Prompt 3.1 — privacy policy from code**
```text
Generate docs/privacy.md for ChapChap from the actual codebase — not a template:
grep migrations for columns (email, phone, dob, location), grep app for permissions
used (CAMERA, LOCATION, RECORD_AUDIO → expect none), list data flows per table
(day5_onboarding_*, profiles, ugc, safety). Include: what we collect, why, retention,
deletion path (delete-my-account Edge Function — quote its code), children/teen
policy (13+, school consent recommended), contact email, last-updated date.
Mark anything you could not verify with UNKNOWN — do not invent.
```

**Prompt 3.2 — Data Safety & IARC answers**
```text
Answer Google Play Data Safety and the IARC questionnaire for ChapChap as
structured markdown in docs/STORE_FORMS.md: every question with option chosen,
code-evidence for the choice, and residual-risk note. For UGC questions, cite the
report/block/delete enforcement paths in day9/day11/day12 migrations. For 'Data
encrypted in transit', cite the Supabase CLI stack config. Flag any question whose
honest answer is 'unavailable in current build'.
```

**Prompt 3.3 — listing copy**
```text
Write the Play listing in docs/STORE_LISTING.md: app name, short desc (≤80 chars),
full desc (≤4000, with an honest 'Preview demo with synthetic data' disclosure),
5 feature bullets tied to real screens, 'What's new' for v0.2.0, category, tags,
content-rating rationale, and two localized variants (en-UG, en). No fake social
proof, no "Millions of students", no store badge art.
```

**Exit gate:** privacy policy live at a public URL; STORE_FORMS.md complete with zero UNKNOWN in SECURITY-relevant answers; listing copy approved by the human owner; keystore created and backed up (or Play App Signing enrolled); no signing material in Git.

**Timebox:** 1h12m. Legal review is NOT in this timebox — schedule it; block submission until done.

---

# Block 4 — Testing, E2E smoke & release engineering · 1.2h

**Objective:** A release candidate that a robot and a teenager can both survive.

**Agent tasks**
1. **E2E smoke with Maestro** (free, no device farm needed locally): flows for (a) cold start → onboarding → campus select → consent → home, (b) Discover swipe → open profile, (c) Feed poll vote, (d) Report flow reaches confirmation, (e) sign-out → cold start → demo session restored. Add `.maestro/` flows + `npm run e2e` script; CI job optional (keep PRs fast; run on tags).
2. **Instrumentation**: add Sentry (`sentry-expo`, free tier) behind `EXPO_PUBLIC_SENTRY_DSN` — no DSN committed; scrub PII via beforeSend hook; verify the release build reports a test crash to a private project.
3. **Release engineering**: bump version → `0.2.0` (`app.json` + `package.json` lockstep), `android.versionCode` → 2; commit; tag `v0.2.0`; extend CI to upload the signed bundle to Play **internal testing** on tags (requires `PLAY_SERVICE_ACCOUNT_JSON` secret — document, don't fabricate it); release notes in `docs/RELEASE_NOTES_v0.2.0.md`.
4. **Bundle verification**: re-run `verify-standalone-apk.sh` on the release artifact; confirm `versionName 0.2.0` inside (`aapt dump badging`) — the preview APK must never carry test/fixture strings.

**Prompt 4.1 — Maestro flows**
```text
Write Maestro YAML flows under .maestro/ for the six flows listed in
Block 4 task 1 against apps/mobile. Use testID attributes — add them sparingly
where missing (max 10 attributes). Provide the exact `maestro test` commands and
expected pass output. If a flow cannot pass on the current build (e.g. needs auth),
make it fail loudly with a clear message, don't skip.
```

**Prompt 4.2 — Sentry wiring**
```text
Integrate sentry-expo correctly for Expo SDK 58 release builds: install, plugin
config in app.json, wrap root layout, beforeSend stripping email/phone/name
fields (read src/auth/config.ts and migrations to enumerate PII fields), source
map upload via sentry-cli in CI (documented, secrets-based). Verify a deliberate
test exception from the demo build shows up scrubbed. Do not enable performance
tracing.
```

**Prompt 4.3 — release checklist runner**
```text
Act as a release manager with a checklist. For ChapChap v0.2.0 run and verify:
(1) semver bump everywhere; (2) signed AAB/APK builds (or the command for the
owner to run with the keystore); (3) verify-standalone-apk.sh PASS; (4) versionCode
incremented; (5) CI green on the tag; (6) artifact size unchanged ±5%; (7) release
notes in plain language. Output a signed checkbox list; any unchecked item blocks
submission and says why.
```

**Exit gate:** all Maestro flows pass on at least one physical Android device (or documented emulator equivalence); Sentry receives one scrubbed test event; RC artifact built and locally verified; tag pushed; CI green.

**Timebox:** 1h12m. If device testing is impossible in the window, say so in the release notes — never fake a device pass.

---

# Block 5 — Submission, go/no-go & monitoring · 1.2h (or 45 min strict)

**Objective:** Actually ship it into the review pipelines — or know exactly what blocks you, with names.

**Human-required actions (agent prepares, human executes)**
1. **Play Console** (needs a Google account + $25 one-time): create app, enroll **Play App Signing**, upload the signed bundle from Block 4, complete Data Safety + IARC + target audience (13+), set category Social, upload icon/feature graphic/screens, privacy policy URL, content rating, **phased release 10%**, "Managed publishing" ON. Internal testing first — share the opt-in link with 5 testers (friends/classmates), 48–72h feedback burn-in, then promote to production.
2. **App Store** (needs Apple Developer $99/yr — skip if not enrolled): `eas build --platform ios --profile production`, upload via Transporter, same metadata via App Store Connect, age rating 12+ (frequent/intense themes: none), review notes explaining the demo flag, and "unlisted" distribution is NOT allowed — must go through review or TestFlight.
3. **Go/No-Go checklist** (must all be true): BLOCKED permissions empty ✓, privacy policy URL live ✓, deletion path documented ✓, demo-only flag documented in release notes ✓, no real student data in the build ✓, moderation contact published (even a support email) ✓, crash-free target stated ✓, rollback = "hold phased release at 10% + previous AAB is re-promotable" ✓.
4. **Monitoring**: Sentry dashboard (crash-free sessions ≥ 99.5%, alert on crash spike); Play vitals (ANR < 0.47%); a feedback inbox (Gmail label `chapchap-release`); **safety reports SLA** — even "48h triage" written in the Safety Centre copy; rating velocity watch week 1; GitHub Discussions enabled for opt-in beta feedback; `SECURITY.md` with responsible-disclosure email.

**Prompt 5.1 — release manager go/no-go**
```text
Run the Block 5 go/no-go list verbatim. For each item, answer YES/NO/UNKNOWN
with evidence (file/URL/CI link). For any NO or UNKNOWN, state the owner (human
vs agent) and the earliest unblock time. End with: "RELEASE: GO / CONDITIONAL-GO /
NO-GO" — one line, no hedging.
```

**Prompt 5.2 — monitoring pack**
```text
Create docs/MONITORING.md: Sentry alert rules (crash-free <99.5% 1h), Play vitals
thresholds, safety-report triage rubric (P0: threat/self-harm → immediate
takedown + report to authorities per UG law; P1: harassment → 24h; P2: spam →
72h), first-week checklist (day 0/1/3/7), rollback trigger definition, and a
public status-page placeholder. Include the exact URLs to watch.
```

**Exit gate:** signed build in internal track OR an explicit blocker memo with owners and dates; go/no-go signed by the **human owner** — never by the agent.

**Timebox:** 1h12m (strict mode: 45 min checklist only). Store review clocks start after this block, not before.

---

# Appendix A — Top 30 sector repositories (verified 2026-12-01, `gh search --sort stars`)

*Sector = youth/student social discovery with safety tooling; no mature teen-specific OSS exists, so anchors are adjacent open ecosystems. “Take” = what to adopt.*

| # | Repository | ★ | Take |
|---|---|---|---|
| 1 | `sherlock-project/sherlock` | 119,789 | OSINT across social networks — informs impersonation/fake-account risk in school signup design |
| 2 | `expo/expo` | 53,893 | Upstream Expo — SDK behavior, plugins, EAS docs |
| 3 | `mastodon/mastodon` | 50,617 | Feed/timeline architecture, moderation tooling, report lifecycle |
| 4 | `jondot/awesome-react-native` | 35,719 | Distilled RN best-practice index |
| 5 | `infinitered/ignite` | 19,956 | RN app architecture & boilerplate playbooks |
| 6 | `simplex-chat/simplex-chat` | 19,805 | Identity-minimizing 1:1 messaging — privacy benchmark |
| 7 | `LemmyNet/lemmy` | 14,695 | Community model + report safety queue (PostReports) |
| 8 | `diaspora/diaspora` | 13,652 | Privacy-first pods; local-first consent patterns |
| 9 | `misskey-dev/misskey` | 11,412 | Reaction/micropost UX; moderation UI patterns |
| 10 | `owncast/owncast` | 11,711 | Live rooms concept; keep experimental |
| 11 | `fluxerapp/fluxer` | 11,209 | Open messaging for small friend graphs |
| 12 | `sdelements/lets-chat` | 9,783 | Self-hosted chat for small teams; minimal-feature chat reference |
| 13 | `bluesky-social/atproto` | 9,737 | Identity portability & PDS ideas; informs school-verified handles |
| 14 | `pixelfed/pixelfed` | 7,157 | Photo-first social + privacy controls |
| 15 | `Dimillian/IceCubesApp` | 7,111 | Native client polish bar for feed interaction |
| 16 | `humhub/humhub` | 6,797 | Enterprise campus-intranet patterns; spaces, pins, announcements |
| 17 | `EBazarov/nsfw_data_source_urls` | 3,577 | Training-data provenance caution; do NOT ship filters client-side |
| 18 | `madhavanmalolan/awesome-reactnative-ui` | 3,459 | UI component catalog for RN |
| 19 | `nz-m/SocialEcho` | 2,428 | Social platform with automated moderation & context-aware auth — closest "moderated youth social" analogue |
| 20 | `roninoss/create-expo-stack` | 2,573 | Expo stack presets (compare yours) |
| 21 | `movim/movim` | 2,083 | Decentralized social UI patterns (XMPP) |
| 22 | `opencoredev/social-sdk` | 872 | Typed SDK shapes for cross-platform social APIs |
| 23 | `LYiHub/platform-war-public` | 785 | GraphRAG over social content — research note only |
| 24 | `metabolist/metatext` | 715 | Lightweight social client focus mode |
| 25 | `YYJeffrey/july_client` | 552 | Campus-square WeChat mini-program (校园广场) — closest campus-social analogue |
| 26 | `hootlex/laravel-moderation` | 527 | Lightweight approve/reject workflow to mirror in Safety Centre RPCs |
| 27 | `meetqy/flutter_dating_template` | 482 | 35-screen flow inventory; checklist for onboarding parity (dating stays GATED OFF) |
| 28 | `catalinmiron/react-native-dating-app` | 457 | RN card-gesture math for Discover (dating features remain gated off) |
| 29 | `fcakyon/content-moderation-deep-learning` | 406 | Multimodal moderation baseline if you ever score UGC server-side |
| 30 | `ruvnet/guardrail` | 158 | Output guardrails pattern for on-device safeguards |

**How to use the list:** pick exactly one *architecture* anchor (`mastodon` report lifecycle **or** `lemmy` PostReports), one *UX* anchor (`misskey` reactions / `july_client` campus square), one *implementation* anchor (`ignite` conventions), and one *safety* anchor (`SocialEcho`). Mixing more produces incoherent apps.

# Appendix B — Top 20 UI/UX & app-design repositories (verified 2026-12-01)

| # | Repository | ★ | Take |
|---|---|---|---|
| 1 | `VoltAgent/awesome-design-md` | 130,105 | DESIGN.md prompt scaffold for Blocks 2/3 |
| 2 | `bradtraversy/design-resources-for-developers` | 67,511 | Reference index for fonts/icons/art direction |
| 3 | `google-labs-code/design.md` | 29,241 | Formal spec for describing a visual identity to coding agents |
| 4 | `meta/astryx` | 34,174 | Agent-ready design system structure |
| 5 | `callstack/react-native-paper` | 14,506 | Material semantics for forms/snackbars |
| 6 | `tamagui/tamagui` | 14,322 | Compiler parity styling — evaluate later (high churn now) |
| 7 | `DouyinFE/semi-design` | 10,507 | Dense enterprise design language |
| 8 | `akveo/react-native-ui-kitten` | 10,670 | Theme mapping system — our tokens mirror this |
| 9 | `found-labs/react-native-reusables` | 8,746 | Restraint & composition over decoration |
| 10 | `nativewind/nativewind` | 8,132 | Utility styling if you ever migrate; do NOT mix now |
| 11 | `phosphor-icons/homepage` | 7,888 | Icon family with weight variants |
| 12 | `wix/react-native-ui-lib` | 7,154 | Layout/list primitives patterns |
| 13 | `gluestack/gluestack-ui` | 5,368 | Accessible copy-paste primitives |
| 14 | `iconify/iconify` | 6,423 | Universal icon syntax — icon-consistency audit |
| 15 | `design-tokens/community-group` | 2,192 | DTCG token format spec for Block 2 |
| 16 | `software-mansion/react-native-reanimated` | 11,111 | Motion implementation bar |
| 17 | `dohooo/react-native-reanimated-carousel` | 3,439 | Discover carousel math |
| 18 | `osdnk/react-native-reanimated-bottom-sheet` | 3,330 | Report-sheet gestures & a11y |
| 19 | `salesforce-ux/theo` | 1,989 | Token transformation pipeline |
| 20 | `hamen/material-3-skill` | 1,626 | M3 skill patterns for Claude/agents |

**Human-made quality bar:** every visual decision cites (a) a token, (b) a reference pattern from this table, or (c) a real photo in the bundle. Anything else is generic AI output and gets rejected in review.

# Appendix C — Remaining gates (owners, not aspirations)

| Gate | Why it blocks public use | Owner | Earliest |
|---|---|---|---|
| Legal review of privacy policy & teen ToS | Uganda DPA 2019 + app-store attest requirements | Founder + lawyer | 1–2 wks |
| Real authentication backend (Supabase prod project) + RLS audit on it | Demo proves code paths, not your infra | Eng | 2–4 days |
| School/age verification actually implemented server-side | Teen-safety core promise | Eng + schools | 2–4 wks |
| Moderation ops (staff, SLA, escalation incl. self-harm → authorities) | Play UGC policy + user safety | Ops | Parallel |
| Supabase service-role rotation & secret scan re-audit | Key hygiene before any real user data | Eng | Same day |
| Play/App Store accounts & signing governance | Distribution laws | Founder | This sprint |
| npm audit remediation plan | 11 moderate advisories (Day 14) | Eng | 1 sprint |
| E2E on physical low-end devices (2GB RAM) | Reality of Ugandan device market | Eng | This sprint |
| Crash/ANR SLAs agreed + reviewer for store text | Accountability | Founder | This sprint |

**Release to "public" = internal testing → 10% phased rollout → 100%. Never a big-bang launch.**

# Appendix D — One-shot master prompt (if you prefer a single agent run)

```text
Execute Blocks 1→5 of docs/PUBLIC_RELEASE_PLAYBOOK.md for ChapChap v0.2.0.
Hard stops: (a) any SECURITY audit finding; (b) any unverified claim about
permissions/data flows; (c) any signing credential requested in plaintext;
(d) any instruction requiring a store-account action — list it for the human
with the exact console path instead. Deliver: RELEASE_AUDIT.md, VISUAL_AUDIT.md,
STORE_ARTWORK.md, privacy.md + live URL, STORE_FORMS.md, STORE_LISTING.md,
MONITORING.md, RELEASE_NOTES_v0.2.0.md, signed go/no-go memo. End with the cult
status line: "RELEASE: GO / CONDITIONAL-GO / NO-GO — <one reason>."
```

---

*Prepared 2026-12-01 from live repository inspection and GitHub search data. Star counts drift daily; re-verify before citing in public material. All run IDs reference github.com/ochenjoshua5-jpg/thechapchapapp Actions.*
