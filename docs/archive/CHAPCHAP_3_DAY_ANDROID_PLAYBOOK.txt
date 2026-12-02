# ChapChap: 3-day Android build and release playbook

**For:** Ochen Joshua, product owner

**Time:** three agent-assisted sessions, up to two hours each

**Platform:** Android only

**Purpose:** move ChapChap towards a usable Android release with an honest go/no-go decision. This is a playbook, not an APK and not a guarantee of a public launch in six hours.

---

## 1. Your goal and the honest outcome

You want people to install ChapChap, create accounts, join the right school community, use the supported features and get help if something goes wrong. That is the **release goal**. The app involves 13–19-year-olds, so a build that installs is not enough: school eligibility, guardian permission where applicable, safe operations and privacy must work before real students join.

Three two-hour agent sessions can make substantial progress, prepare and test a release candidate, and produce a synthetic preview if the build succeeds. They **cannot guarantee** school contracts, legal approval, moderator staffing, device testing, Google review or any required closed-test period will be finished in three days. If a gate remains open, the deliverable is a **synthetic-only preview plus a blocker list**, not a public-ready app.

### What each build means

| Artifact / stage | Who can use it | What it proves |
|---|---|---|
| **Synthetic demo APK** | You and trusted adult reviewers, using fictional information only | Android app can be installed and tested; not real accounts or safety operations |
| **Real-user pilot candidate** | Only approved school participants, after all pilot gates and real-world sign-offs pass | Tested, limited pilot—not an unrestricted public launch |
| **Play release AAB** | Play testing/production tracks after applicable review and approvals | Google Play can generate device-specific installs; submission is not approval |
| **Direct-install release APK** | Only authorized recipients after release gates pass | Signed installable Android file; not a substitute for Play review |

APK is an Android installation file. Google Play generally uses an **Android App Bundle (AAB)** for new apps; plan for both a test APK and a Play AAB. An iPhone requires a separate iOS project/build and App Store process; this playbook does not cover it.

## 2. Current starting point (check again at the beginning of Day 1)

As of 2026-12-01:

- The repo contains an Expo/React Native prototype, demo fixtures and Supabase migrations. The actual student eligibility process is **not implemented**. `verify-school-membership` returns 503. Existing community RPCs do not yet enforce the proposed school and guardian-permission requirements.
- Demo reports stay on the device; real operational report delivery, trained coverage and escalation are not established. Real-user chat and media remain off. Keep them off until separately reviewed and tested.
- The PR #34 GitHub Actions run [46626571468](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46626571468) succeeded for its quality/database job and standalone synthetic APK build. Its artifact `ChapChap-v0.1.0-preview-ba0ecf3.apk` was reported available until **2026-12-15 10:55 UTC**. It is a historical demo artifact from that PR run, not proof of current-main release readiness. GitHub access may be required. Check current run, artifact, source commit and expiry before using it.
- `apps/mobile/eas.json` has a **development-client demo profile**, not a proven production profile. The existing GitHub Actions workflow has a separate standalone demo build. `ug.chapchap.preview` is the current configured package name; confirm the permanent package before publishing.
- The detailed evidence and outstanding items are in `PLAY_READINESS_REVIEW.md`, `DAY7_RELEASE_ACCEPTANCE.md`, `API_CONTRACTS.md`, and `DAY6_SAFETY_HANDOFF.md`. Historical docs may have been superseded; inspect current code, CI and decisions.

**Do not use real students' photos, names, IDs, dates of birth, phone numbers, guardian contacts, schedules or precise locations in test data.** Real pupil photographs are outside the agreed synthetic-only scope. Do not claim school affiliation, staffing, legal compliance, encryption, verification or response times unless actually established and reviewed.

---

## 3. Before Day 1: owner preparation (parallel to the agent sessions)

These are actions for **you and your partners**, not things the agent can approve or invent. A missing item is a blocker, not a reason to bypass safety.

### A. School and safeguarding

- [ ] Identify a real school decision-maker and safeguarding liaison for **each participating campus**. Confirm the actual campus names; don't infer that a school has agreed because a document names it.
- [ ] Agree in writing who checks a student's age band and campus from the school's existing records, who can issue/revoke an invitation, and how a student is removed.
- [ ] Obtain an approved guardian-permission process for under-18s **before collecting their account information**. A student clicking a checkbox is not guardian permission.
- [ ] Name a trained safety lead and deputy, working hours, an escalation and emergency handoff, and what happens when nobody is available. The owner supplied Ochen Joshua and `ochenjoshua5@gmail.com` as contact; independently verify mailbox control, delivery and coverage. Do not promise an SLA without demonstrated capacity.
- [ ] Confirm a test-only process for synthetic reports, abuse simulations, and a contact who can review evidence safely.

### B. Legal and privacy

- [ ] Ask Ugandan counsel to identify the data controller, lawful basis, under-18 requirements, school responsibilities, host and cross-border transfers, retention and deletion/appeals rules.
- [ ] Have counsel and schools approve the actual privacy notice, consent/permission process, community standards, safeguarding escalation and any safety-evidence exception. A draft or agent-written text is not approval.
- [ ] Prepare a public privacy-policy URL and, if the app offers account creation, the required external account-deletion request URL in addition to an in-app path. Review [Google Play policy](https://support.google.com/googleplay/android-developer/answer/16933379?hl=en).

### C. Accounts, equipment and access

- [ ] Make sure you can access the repo and a GitHub Actions runner or a computer with Docker and the required Android SDK/JDK; identify a physical Android phone and a smaller-screen device or emulator.
- [ ] Have the owner of an isolated **non-production** Supabase project approve its use. Do not point reset/test commands at a production database. Ask an authorized operator to deploy only after reviewing the environment and migration plan.
- [ ] Set up a Play Console account and complete any identity/organization verification. Decide who owns it and the signing keys. Never paste credentials, private keys, recovery codes, service-role keys or passwords into agent chat or the client app.
- [ ] Provide only factual answers the agent needs: intended test audience, campus names, approved feature scope, public contact, and the human approvers. Do not claim approval that has not happened.

### D. Three decisions to make now

1. **Release scope:** keep the first release small: approved campus discovery and text/poll features only once real-user gates and safety are working. Keep chat, media, stranger DMs, romantic matching, public visitor tracking and leaderboards off. If those gates cannot be met, publish nothing for real students; a synthetic-only adult demo is the fallback.
2. **Package name:** decide the final Android application ID before publishing; `ug.chapchap.preview` is currently a preview identifier. Do not change or reserve a name without checking Play Console ownership and upgrade consequences.
3. **Distribution:** choose whether you first want an adult-only synthetic APK outside Play, a restricted Play test, or a real-student pilot. A synthetic demo does not satisfy the student pilot gates.

---

## 4. How to run each two-hour session

1. Open this repository in Arena Agent Mode, on the **current Arena branch**. Start with the relevant day's prompt below. Do not assume old PRs or branches are current; ask the agent to report branch and working-tree status.
2. Copy **the entire prompt**, not just the heading. After the agent's preflight, answer factual questions and let it implement a small, complete vertical slice.
3. Watch the clock. If the environment setup is blocked for 45 minutes, ask the agent to use the repo's documented offline/synthetic path, record the blocker and continue only with work that can be validated. Do not fake a green test or create an unsafe workaround.
4. At the end, require a written handoff: files changed, exact commands and results, migration/function changes, unresolved issues, and **GO/NO-GO** for the next stage.
5. Changes persist in the workspace. Ask explicitly if you want a commit, push, PR or merge. A merged PR is **not** a backend deployment, a completed device test, or Play approval.
6. Between sessions, complete the human actions in parallel. If approvals are pending, the agent must keep the corresponding real-user gate closed.

### Shared instructions to prepend to every session

```text
Work only in the current repository and current Arena branch. Do not commit,
push, open or merge a PR unless I ask. Preserve my existing work and do not
introduce real student information. This is a non-romantic school-community
app for ages 13–19. Real-user chat, media and stranger DMs stay off unless a
separate reviewed gate is explicitly approved and tested. No client-controlled
identity, age, campus, permission, role or verification. Default deny, RLS,
minimal DTOs, server-side authorization, tests and no secrets in the client.
Use existing docs and source as the starting point. Check licensing and Expo
compatibility before adding dependencies; use open-source references for
patterns, not as a substitute for testing. Do not claim legal approval,
moderation coverage, a signed build or test results unless demonstrated.
Announce your small slice, implement it, run relevant checks, update
`docs/API_CONTRACTS.md` and provide exact results and release blockers.
```

---

# DAY 1 — Make identity and eligibility trustworthy

**Two-hour outcome:** a reviewed, testable eligibility design and as much of the server-side boundary as can be implemented safely. The target is **not** to enable student accounts before the human approvals and complete tests exist.

### Time box

| Time | Action | Expected output |
|---|---|---|
| 0:00–0:15 | Agent preflight: read current code, migration history, CI, gates and school-verification function | Current-state table; no assumed approval |
| 0:15–0:35 | Design campus and age-band authorization, guardian-permission evidence, issuance and revocation with minimal data | Reviewed contract and clear open decisions |
| 0:35–1:30 | Implement the smallest safe server slice and negative tests | Default-deny code/migration and test cases; keep release gate off |
| 1:30–1:50 | Run mobile checks and fresh isolated DB/authorization tests where available | Exact results and failures |
| 1:50–2:00 | Document handoff and next task | Day 1 GO/NO-GO |

### Paste this prompt after the shared instructions

```text
DAY 1: Build the server-authoritative school eligibility foundation, not a
production launch. Read docs/API_CONTRACTS.md, docs/PLAY_READINESS_REVIEW.md,
the existing profiles/onboarding/discovery/UGC/safety migrations, the current
verification migration and verify-school-membership function, and their tests.
Show me the current branch, CI result, implemented paths and release gates.

We need a future school-controlled, campus-specific, expiring, random,
single-use challenge. Only a trusted school workflow can establish age band,
guardian permission when applicable, school membership and approved campus.
Before student data is collected, the relevant school/legal process must
already be approved. Do not store exact DOB, phone, guardian contact, student
ID or raw documents. No student checkbox may substitute for guardian consent.

Design and implement the smallest safe vertical slice possible: default-deny
server eligibility and restricted issuance/permission records; hashes rather
than plaintext codes; rate limits; transactionally atomic consumption and
activation; server-derived identity; revocation/withdrawal. Do not expose a
working redemption endpoint or relax pending-only verification until the
whole transaction, access gating, real-stack tests and human approvals exist.
If the complete slice cannot be finished safely, leave all real-user entry
points disabled and document exactly what remains. Use forward migrations,
least privilege and RLS, not edits to applied migration history.

Test unauthorized, anonymous, other-user, wrong-campus, expired, replay,
concurrent redemption, missing/withdrawn permission and direct-write bypass;
include positive cases only with synthetic accounts and server-side fixtures.
Make community endpoints default-deny without authoritative eligibility,
without accidentally breaking safety access or making unsupported claims.
Run `npm run check`, a fresh local Supabase reset and `supabase test db` if
Docker is available; otherwise document the exact blocker and use a mock/offline
fixture without calling it a full pass. Update the contract and handoff, list
files, commands/results, missing human decisions and a GO/NO-GO.
```

### Day 1 owner checklist

- [ ] Give the agent the **actual** approved school process, or say it is pending. Don't send student information.
- [ ] Review whether eligibility can be revoked, whether school staff can only act within their campus, and whether no one can verify themselves.
- [ ] Confirm the agent's tests prove behavior, not just that a screen hides a button.

**Day 1 exit gate:** The baseline still denies real-student access by default; no secrets or real students' information have been introduced. If eligibility is not completely implemented and tested, it remains disabled. Continue Day 2 with synthetic data only.

---

# DAY 2 — Safety, privacy and a complete synthetic journey

**Two-hour outcome:** make measurable progress on report/block and account privacy, and test a complete fictional-user journey. Operational safety and legal approval require real people and may outlast this session.

### Time box

| Time | Action | Expected output |
|---|---|---|
| 0:00–0:15 | Read Day 1 handoff; check safety, deletion and current permissions | Prioritized gap list |
| 0:15–1:05 | Implement/test one or more safety and access-control slices | Working server-side controls or explicit blocked state |
| 1:05–1:35 | Verify synthetic signup/eligibility → profile → Discover → approved feed → report/block | End-to-end evidence or exact failures |
| 1:35–1:50 | Produce honest draft privacy/Data Safety/deletion materials from observed data flows | Drafts marked awaiting approval |
| 1:50–2:00 | Test, record results and owner actions | Day 2 GO/NO-GO |

### Paste this prompt after the shared instructions

```text
DAY 2: Continue from the Day 1 handoff. Inspect the safety migrations,
report/block UI and adapters, moderator authorization/audit, deletion function,
onboarding access gates and current docs before editing. Recheck current
branch and preserve unfinished work.

Build the smallest complete safety slice: a report from a synthetic account
must be persisted by a server-authorized path, visible only in a restricted
moderator queue, actionable by an authorized moderator, and never disclose the
reporter or private evidence to the subject. Verify bidirectional blocks in
all shipped community surfaces, content removal/restriction, rate limits,
retry behavior and audit events. Prove anonymous, cross-user, non-moderator,
suspended and other-campus denials. Do not claim reports reach actual staff
until delivery and real staffing have been verified; demo reports remain
clearly local. Never enable real chat/media or bypass Day 1 eligibility gates.

Review account withdrawal/deletion, retention and backup limitations. Add
only tested technical changes; write privacy policy, deletion and Data Safety
material as drafts with owner/legal fields marked unresolved. Do not publish,
certify or claim compliance. Check the supplied safety contact as unverified;
do not invent coverage, response times or an emergency number.

Run a synthetic end-to-end journey from signup/verification where genuinely
available through profile, Discover, approved feed, report, block and review;
otherwise explicitly mark each skipped step. Run mobile checks and native
Supabase/pgTAP/function integration tests if available; no mocks counted as
native passes. Update docs/API_CONTRACTS.md and write a Day 2 handoff with
actual results, remaining legal/staffing decisions and GO/NO-GO.
```

### Day 2 owner checklist

- [ ] Have the actual safety lead and deputy walk through a **fictional** report and verify where it arrives and how it is escalated.
- [ ] Ask counsel and schools to review the draft terms, permission, privacy, retention and deletion process. Record who approved what and when; keep unresolved parts marked.
- [ ] Confirm how a student reports danger without relying on an unstaffed app. Don't promise 24/7 cover or response times unless established.

**Day 2 exit gate:** No real student pilot unless eligibility and safety delivery, staff coverage, school and legal permission, privacy/withdrawal and access tests are all established. A simulated demo report alone is not operational moderation.

---

# DAY 3 — Android build, device QA and release decision

**Two-hour outcome:** generate and inspect a candidate Android artifact if the environment permits; perform or record actual device checks; prepare the Play package and a decision. If real-user gates remain incomplete, the candidate must remain **synthetic-only**.

### Time box

| Time | Action | Expected output |
|---|---|---|
| 0:00–0:15 | Review Day 1–2 gates and choose demo vs real candidate | Signed-off scope and exact commit |
| 0:15–1:00 | Run full tests, start Android build, inspect manifest/signature and bundle when available | Build artifact with provenance, or explicit blocker |
| 1:00–1:35 | Install and test on a real phone, including accessibility/offline | Recorded device QA or untested status |
| 1:35–1:50 | Complete draft listing / Play checklist against shipped behavior | Reviewable store package, not submitted claims |
| 1:50–2:00 | Acceptance report and GO/NO-GO | Download link if generated, plus blockers |

> Android builds can exceed the two-hour window or wait in a free queue. Start early. An agent may launch the existing CI workflow only after the user authorizes any needed commit/push; otherwise use a local build if the environment supports it. Never say a queued or running job passed.

### Paste this prompt after the shared instructions

```text
DAY 3: Read the prior handoffs and current repository, workflow, app.json,
eas.json, API contracts and Play readiness review. Verify branch, exact commit,
changes, CI and feature gates. Produce the strongest SAFE release candidate:
if any real-user approval or security gate is incomplete, build only a clearly
labelled synthetic demo and do not connect it to real student data.

Run mobile typecheck/lint/tests and fresh native Supabase reset and complete
pgTAP/authorization tests where available. Report exact results, including
warnings; do not use past CI as evidence for a newer commit. Audit dependencies,
secrets, RLS, storage/Realtime boundaries, logging, unsafe profile DTOs,
rate limits, and intended backend config. Report skipped checks. Do not embed
secrets or silently change an existing deployed project.

Use the existing GitHub Actions standalone APK workflow or a local Android SDK
build. Do not pretend the EAS development-client demo profile is a standalone
release. If a build requires commit/push, ask me first. Do not request private
keys in chat. For each produced file give source SHA, build ID, filename, size,
SHA-256, signing certificate identity/type, package ID, version code, target
API and merged permissions, and an accessible artifact link/expiry. Explicitly
label debug/demo signing vs production signing. For Play, prepare an AAB using
an owner-managed signing setup; no credentials in the repository. Inspect the
actual generated manifest and artifact, not only app.json.

Test the installed APK on actual Android devices only if devices are available:
small and standard screen, large text, TalkBack, keyboard/safe areas, reduced
motion, offline/slow network, image failure, recovery after restart, complete
synthetic journey, report/block and deletion. Record device models and results;
do not call automated unit tests device QA. Ask me to perform unavailable phone
checks and give me a short checklist.

Prepare a truthful draft listing, content-rating questionnaire inputs, data
flow inventory, Data Safety worksheet, privacy/deletion URLs and screenshot /
feature-graphic checklist from actual shipped behavior. Verify current Play
target API, signing, testing and child-safety policy from official sources;
leave missing URLs and human/legal answers as blockers. Do not upload or publish
without my explicit authorization, and do not assert Play approval.

Write a final acceptance report: changed files, migrations/functions, tests
and exact results, artifact provenance and download, gate states, open defects,
human approvals, a GO/NO-GO for adult synthetic demo, student pilot, Play
Internal Testing and public production, and the next smallest safe action.
```

### Day 3: what you do on an Android phone

1. Download only the agent-identified artifact from the trusted GitHub run or approved distribution; verify its source commit, checksum and demo/release label. Do not install an unknown APK.
2. If installing an APK outside Play, Android may ask you to allow your browser/file manager to install it. Enable this only for the trusted test installation, then turn it back off. Don't enter real student data into a demo.
3. Open the app; confirm it starts after closing and reopening. Walk through the fictional account, profile, campus discovery, approved sample feed, report and block. Confirm demo warnings tell you that reports are not delivered.
4. Test airplane mode and reconnect; use a small screen or large text; open the keyboard; turn on TalkBack and reduced animation. Check important buttons are visible, labeled and usable, and errors/drafts are handled safely.
5. Record the phone model, Android version, artifact hash, test date, each failure and a screenshot **without personal information**. Send the agent the results; do not call untested items passed.
6. Only after a real-user candidate has passed all gates, use the owner-controlled Play Console process to upload an appropriately signed AAB to an appropriate restricted track. Verify Play-delivered install and actual version; public production is a separate decision.

---

## 5. Final release gate: answer every question honestly

| Gate | Required evidence | Status: fill in |
|---|---|---|
| Scope | Exact shipped features, campuses and teen-safe exclusions | NOT CHECKED / PASS / BLOCKED |
| School permission | Signed school process and named responsible contacts | NOT CHECKED / PASS / BLOCKED |
| Under-18 permission | Approved pre-collection guardian permission and withdrawal process | NOT CHECKED / PASS / BLOCKED |
| Membership and access | Atomic verification and server authorization; bypass, replay and concurrency tests pass | NOT CHECKED / PASS / BLOCKED |
| Moderation | Real report delivery, trained staffed lead/deputy, escalation and report/block tests | NOT CHECKED / PASS / BLOCKED |
| Privacy/deletion | Approved policy, data flow inventory, in-app and external deletion process tested | NOT CHECKED / PASS / BLOCKED |
| Security | Fresh reset, RLS/negative/function tests, secrets and dependency review on release SHA | NOT CHECKED / PASS / BLOCKED |
| Android QA | Actual install, device/accessibility/offline checks on the release artifact | NOT CHECKED / PASS / BLOCKED |
| Artifact | Package, version, target API, manifest, checksum, signing and source provenance verified | NOT CHECKED / PASS / BLOCKED |
| Play | Accurate listing, data safety, rating, child-safety review and required testing | NOT CHECKED / PASS / BLOCKED |
| Approvals | Owner, school, safeguarding, Ugandan counsel and applicable store policy review | NOT CHECKED / PASS / BLOCKED |

**Decision rule:** Any missing real-user safety, eligibility, privacy or human approval = **NO-GO for student testing and production**. A green build, merged PR, download link or Play upload does not override a blocker. Adult synthetic demo may be a separate GO if its limitations are clear and it uses no real student data.

## 6. Play Store requirements to verify when ready

- Google says new apps and updates must meet its current target API requirement; verify the actual candidate artifact and current official page: [target API requirements](https://developer.android.com/google/play/requirements/target-sdk).
- For qualifying **personal** Play developer accounts created after 2023-11-13, Google describes a **closed test with at least 12 testers continuously opted in for 14 days** before applying for production access. It is not a blanket Internal Testing requirement, and account eligibility must be checked in Play Console: [testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).
- Review rules for [user-generated content and deletion](https://support.google.com/googleplay/android-developer/answer/16933379?hl=en) and, if applicable to the selected category, [child safety standards](https://support.google.com/googleplay/android-developer/answer/14747720?hl=en). Policy review and Google approval are separate from agent work.

## 7. What to send the agent after each day

```text
Day: ___       Date: ___       Branch / candidate SHA: ___
Human approvals obtained (who/what/date): ___
Still awaiting school/legal/safety decisions: ___
Actual command and test results: ___
Files/migrations/functions changed: ___
Build URL, type, SHA-256 and expiry (or not built): ___
Device checks actually completed (model / Android version): ___
Top unresolved blockers: ___
Decision: adult synthetic demo GO/NO-GO ___;
student pilot GO/NO-GO ___; Play production GO/NO-GO ___.
Next smallest safe task: ___
```

## 8. If the three days are not enough

Don't stretch a false “final APK” over unfinished work. Continue in two-hour slices in this order: **eligibility and access → operational safety → legal/privacy and deletion → Android device QA and signed artifacts → Play testing and approval**. If a human or environment gate blocks one track, work on a different synthetic-only slice and document the dependency. Re-run the relevant tests on the exact release candidate before each go/no-go.
