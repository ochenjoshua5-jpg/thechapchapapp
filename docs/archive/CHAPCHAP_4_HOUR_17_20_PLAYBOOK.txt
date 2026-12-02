# ChapChap: four-hour Android implementation playbook

**Owner direction:** ChapChap is for ages **17–20** and should not use a school or identity verification workflow.
**Purpose:** guide an AI agent through the remaining work in one four-hour session. This is a plan and partial direction update, **not a claim that the app is already changed end to end or ready for public use**.

## 1. What this change means

- The previous 13–19, school-issued challenge approach is no longer the owner's desired product direction. Do not build or activate school verification, identity verification, verified badges or campus-as-proof-of-school-membership.
- A 17-year-old is a minor; 18–20-year-olds are adults. No verification does **not** by itself establish anyone's age, satisfy a legal obligation, or make cross-age interactions safe. The existing demo does not collect or check age. An age checkbox is not proof of age or guardian permission.
- Keep the app non-romantic. Romantic swipe/matching, stranger DMs, public visitor/presence tracking, popularity scores, calls, precise location and public leaderboards remain off. Real-user chat and media remain disabled until separately reviewed and tested. A future accepted-connections-only chat must keep minors and adults separate unless safeguarding review changes the policy and an effective, legally approved way to enforce it exists.
- The owner's choice of no verification should not be quietly reversed by an agent. Ask counsel and the product owner what lawful, privacy-preserving approach, if any, can support the desired 17–20 access boundaries and minor/adult protections **without verification**. If the requirements cannot be met under that constraint, report the conflict and keep the feature off; do not falsely claim it is enforced.
- Use synthetic, non-identifiable data until release gates pass. Campus selection is an optional demo community preference, not proof of age, identity, school or membership. No exact DOB, student IDs, phone numbers, guardian contact, raw ID documents, schedules or precise location in fixtures. Do not claim a school partnership unless confirmed.

## 2. Outcome after four hours

**Best achievable outcome:** a tested, small Android release candidate for the approved scope, accurate documentation, an explicit go/no-go, and a synthetic APK if build infrastructure is available. A public-ready real-user release requires all technical, human, legal, safeguarding and Play gates. Four hours is a work budget, **not a guarantee** that external reviews, staffing, closed testing, a build queue or Google approval will be completed.

If the safeguards for 17-year-olds and adults are unresolved, produce a **synthetic-only adult-review demo**, not an APK connected to real users. Do not present demo reports as delivered or a local fixture as a live account.

## 3. Current baseline to confirm before work

- Current app uses Expo/React Native and has a synthetic demo. Non-demo chat is disabled. The mobile runtime currently accepts only local/private Supabase configuration; a hosted production backend is not established.
- The disabled `verify-school-membership` Edge Function returns 503; the old `profiles.verification_status` is pending-only, and `private.school_eligibility_drafts` is inert with old age-band categories. These are technical legacy artifacts, **not a current requirement to implement verification**. Inspect database history and all clients/tests before changing them; use forward migrations, not edits to applied migrations. Never deploy or delete existing data without inspecting the actual environment and explicit authorization.
- The prototype community RPCs do not enforce a reviewed real-user eligibility/permission model. The moderator queue has been global to assigned moderators, with no trusted campus scope; report delivery, staff coverage and evidence handling are not operationally proven.
- Demo reports remain on the device. School/legal/safeguarding approvals, policy URLs, real deletion flow, Play Console settings, device QA and a current production-signed artifact are not confirmed.
- Historical handoffs and the earlier three-day playbook describe the old 13–19 school-verification proposal. Treat them as historical when they conflict with this document. Re-check current code, CI and PRs, rather than relying on old status reports.

## 4. Before starting: your decisions and materials

These require you and your advisers; the agent cannot certify them.

- [ ] Confirm this app is still a **non-romantic community app** and which public-facing features are required for the first release. Keep chat/media off unless separately approved and tested.
- [ ] Confirm whether campus/group labels remain optional, unverified interests, or should be removed from the product. Do not infer school affiliation.
- [ ] Ask Ugandan counsel and safeguarding leads how to handle 17-year-olds, permission/consent before data collection, eligibility and adult/minor safety under the no-verification constraint. Record any requirements and conflicts, not personal data. No student checkbox should be presented as guardian approval.
- [ ] Appoint an actual trained safety lead and deputy, their coverage, reporting and emergency-escalation process. The owner supplied Ochen Joshua and `ochenjoshua5@gmail.com`; mailbox control, delivery and monitoring still need verification. No untested SLA.
- [ ] Prepare or review the privacy policy, deletion process, data retention and safety-evidence rules, and controller/hosting disclosures with counsel. Identify real privacy and deletion URLs; placeholders are not publication.
- [ ] Confirm Play Console ownership, package ID, target audience, support contact and signing custody. The current package is `ug.chapchap.preview`, not necessarily the permanent choice. Never paste passwords, keys, service-role credentials or recovery codes into agent chat.
- [ ] Have a real Android phone ready. A second small-screen phone or emulator, reliable network and access to GitHub Actions or a local Android SDK/JDK are useful. Device checks require a human or actual device infrastructure.

## 5. How to use this playbook

Open the current ChapChap repository in Arena. Start a timer. Paste the shared instruction once, then each hourly prompt in sequence. The agent must report progress before moving to the next prompt. If work is larger than the remaining hour, finish a coherent, tested vertical slice and record the rest; **do not remove security tests, fabricate approvals, or pretend an unfinished job passed**. If setup is blocked for 45 minutes, document it and use a synthetic/offline fallback where possible.

### Shared instruction — paste before Hour 1

```text
Work only in the current repo and active Arena branch. Preserve uncommitted
work. Do not commit, push, open/merge a PR, deploy, upload, or publish unless
I explicitly ask. The owner now targets ages 17–20 and does not want a school
or identity verification workflow. Do not reintroduce a verification code,
verified badge or school-as-proof requirement. Do not claim age has been
verified or that a checkbox establishes guardian consent.

The app is non-romantic. A 17-year-old is a minor. Keep real-user chat,
media, stranger DMs, romantic matching, visitor/presence tracking, precise
location, popularity scores, calls and leaderboards off until applicable
safeguarding/legal reviews and tested server controls authorize them. Do not
open real-user access if the no-verification decision cannot satisfy the
required minor protections; report the conflict instead.

Use only fictional data. Never trust client-supplied IDs, roles, campus,
consent or age for access control; minimize private data; use RLS, deliberate
grants, default deny, rate limits and positive/negative tests. Do not put
secrets in the app, Git or chat. Use forward migrations and inspect already
applied schema before changes. Do not fabricate compliance, staff coverage,
legal approval, test results or build success. Review relevant GitHub and
official policy references; verify licenses/Expo compatibility before adding
any dependency. Announce files and plan, implement small vertical slices,
run the relevant checks, update docs/API_CONTRACTS.md and write exact results.
```

## Hour 1 — Audit the change and define the access boundary (0:00–1:00)

**Goal:** remove obsolete product assumptions from the implementation plan without making unreviewed claims. Produce a practical, default-deny specification.

| Minutes | Task |
|---|---|
| 0–15 | Inspect current branch, uncommitted work, latest CI/build, onboarding, auth, migrations, feature gates and safety docs. List every 13–19, verification and school-membership dependency. |
| 15–30 | Inventory public entry points and private data; distinguish demo text, internal legacy columns, real verification features and active authorization. Identify any 17/18–20 safety gaps. |
| 30–50 | Write the proposed no-verification access model and test matrix. Ask for decisions if age/safety constraints cannot be resolved; keep real-user access closed. |
| 50–60 | Update contracts and handoff with exact scope, decisions, blockers and next slice. |

### Prompt 1

```text
HOUR 1: Inspect current code, migrations, docs, CI and open PRs for all age,
verification, campus, role, consent, chat and safety dependencies. The new
owner direction is ages 17–20 and no school or identity verification. Find
actual behavior; do not mistake demo copy or database placeholders for a
working feature. Report current build/test status, real-user entry points and
all mismatches before editing.

Update the product/API contract and synthetic UI text to match the new
direction without claiming real eligibility, age checking or approval. Keep
existing security boundaries in place until a tested replacement exists.
Design a privacy-minimized 17–20 access model that does not use verification;
include the unresolved problem of 17-year-olds vs adults, applicable guardian
permission, data minimization, withdrawal and a safe policy for content,
connections and chat. If no lawful/safe model is approved, mark it as a
blocker rather than inventing proof or weakening controls. List server-side
entry points requiring authorization, including direct table grants/RLS and
security-definer RPCs; distinguish historical verification artifacts from
live dependencies. No real data and no remote changes.

Run focused onboarding and contract tests and record exact commands/results.
Write an Hour 1 handoff with the replacement design, owner/counsel decisions,
files changed and a GO/NO-GO. Do not claim full implementation.
```

**Hour 1 pass:** Intended audience and no-verification direction are clear, the demo remains honest, and no unreviewed real-user gate is opened. A checked box or user-editable campus is never proof of age or permission.

## Hour 2 — Implement a narrow safe community slice (1:00–2:00)

**Goal:** implement only features whose authority and safety policy have actually been decided. A real-user implementation must enforce the approved rule at the server, not just hide UI.

### Prompt 2

```text
HOUR 2: Read Hour 1's handoff. Implement the smallest approved community slice
for the 17–20 non-verification product, in the current repository. Do not
introduce school codes, external identity checks or verified badges. If an
age-related rule cannot be safely enforced without a verification method the
owner has rejected, keep that feature off and explain the conflict; do not
invent proof or claim a self-declaration is authoritative.

Audit and enforce the approved server-side access policy for every shipped
read/write operation: identity from Auth; restricted private fields; account
state, consent/permission and withdrawal where applicable; visibility,
moderation and both-direction blocks. Cover direct table grants, RLS and
security-definer functions, not only UI. Any campus preference is not evidence
of school membership. Do not expose age, contact, reports or sensitive data
in public DTOs. Retire legacy verification artifacts only by reviewed forward
migrations, with upgrade and rollback notes and no destructive action against
unknown deployed data. Preserve the disabled endpoint until removal is safe.

Use synthetic users and test anonymous, own-user, cross-user, 17-year-old and
18–20 policy cases where the approved model can distinguish them, unsupported
ages, forged client fields, suspended/withdrawn users, rate limits and retry
idempotency. Do not label a model-derived age as verified. Run fresh Supabase
reset and pgTAP on an isolated stack if available; otherwise document the
blocker and any mock-only results. Run mobile checks, update contracts and
write exactly what is implemented, deferred and still off.
```

**Hour 2 pass:** all enabled real-user paths are authorized by a reviewed server-side model and tested, or those paths remain closed. Synthetic-only preview is acceptable; unsafe partial live access is not.

## Hour 3 — Safety operations, privacy and deletion (2:00–3:00)

**Goal:** make safety claims match actual delivery and operations; keep the app closed to real people if report handling or deletion is not ready.

### Prompt 3

```text
HOUR 3: Inspect report/block UI, RPCs, queue scope, audit, deletion function,
notifications, privacy drafts and any staff assignments. Continue from Hour 2
without losing unfinished changes.

Implement the highest-priority complete safety slice possible with synthetic
fixtures: report from shipped contexts, private evidence, authorized and
appropriately scoped moderator queue/review, content removal or restriction,
block enforcement in both directions, retry/rate-limit behavior and minimal
audit. Do not infer staff authority or campus scope from a user-editable
profile. No actual staff coverage or report delivery is claimed unless I can
verify the actual provisioned team and test an end-to-end delivery. Demo
reports must continue to say they stay on device. If scope cannot be trusted,
fail closed or leave queue unavailable for real use.

Review account deletion/withdrawal across Auth, profile, content, reports,
audit, backups and JWT lifetime. Identify exceptions for counsel; don't claim
immediate total deletion or alter evidence retention without approval. Draft,
but do not publish or certify, a privacy policy, data-flow inventory,
community standards, external deletion process and Play Data Safety answers;
mark unknown controller, hosting, contact, retention and legal facts as open.
Do not enable chat, media or freeform real-user content until approved
safeguards and trained coverage are demonstrated.

Test anonymous, non-moderator, other-user/campus or other-scope, suspended and
withdrawn cases, as well as positive synthetic report/review/block cases.
Run native DB/Edge tests if available, plus mobile tests. Report skipped tests
and write a handoff with the actual operational and human blockers.
```

**Hour 3 pass:** Every safety claim is backed by tested behavior and actual staff readiness, or is labeled unavailable. Privacy and deletion materials remain drafts until human approval.

## Hour 4 — Android QA, build and Play release package (3:00–4:00)

**Goal:** build and inspect the correct artifact for the gates actually passed; produce a truthful owner-ready release decision.

### Prompt 4

```text
HOUR 4: Review all handoffs and current feature gates. Verify current branch,
source SHA, working tree, CI and exact scope. Choose synthetic-only demo unless
all applicable real-user security, safeguarding, privacy, legal and operational
gates are explicitly complete. Run typecheck, lint, full mobile tests and a
fresh local Supabase reset plus pgTAP/Edge integration if available; clearly
separate real stack from mocks and historical runs. Audit bundle/repo secrets,
actual merged Android manifest, data permissions, dependencies and logging.

Build a standalone APK for Android testing using the existing GitHub workflow
or local Android SDK/JDK. The EAS demo development-client profile is not proof
of a standalone APK. Ask before any necessary commit/push or cloud action.
Never request or store signing keys in chat. Report source SHA, workflow/build
ID, filename, size, SHA-256, actual signing type/certificate, package name,
version code, target API, permissions, download link and expiry; if a build is
still running or blocked, say so. A demo/debug-signed APK is not a production
release. Prepare a Play AAB only with an owner-managed approved signing setup.

On real devices if available, test install/boot, small and standard screens,
large fonts, TalkBack, keyboard/safe areas, reduce motion, slow/offline/retry,
image failure, restart and draft preservation, and a complete synthetic journey.
If I have to perform device steps, provide a checklist and record them as not
yet done. Draft an accurate listing, screenshot/icon/feature graphic checklist,
content rating, target audience, Data Safety data flows, privacy/deletion URLs
and child-safety requirements from current official sources and real shipped
behavior. Do not submit, publish or claim approval.

Write a final report: files/migrations/functions; exact commands and results;
artifact provenance or precise blocker; feature gates; outstanding technical,
safeguarding, legal, staffing, device and Play items; and GO/NO-GO separately
for a synthetic APK, real-user pilot, Play Internal Testing and public release.
```

**Hour 4 pass:** a tested artifact is labeled correctly and traceable to its source, or the build is explicitly blocked. No public release is approved while safety, privacy, device or legal gates remain open.

## 6. Android and Google Play: practical steps

1. **Synthetic APK:** use a trusted CI artifact linked by the agent for the exact commit, check its hash and signing type, and install only on a test phone. GitHub artifact access and expiry apply. Outside-Play installation may need Android's “install unknown apps” permission; restore the setting after testing. No real student information in a demo.
2. **Release artifact:** a production candidate requires an owner-controlled signing process, appropriate version and package identity, and inspection of its actual manifest and bundle. A Google Play **AAB** and an installable APK are different artifacts; a Play upload is not the same as a direct APK download.
3. **Policy and target API:** verify the then-current [Play target API rules](https://developer.android.com/google/play/requirements/target-sdk), [UGC and account deletion requirements](https://support.google.com/googleplay/android-developer/answer/16933379?hl=en), and, where applicable, [Child Safety Standards](https://support.google.com/googleplay/android-developer/answer/14747720?hl=en). Have counsel and the Play account owner assess the actual product and audience; do not guess the correct declarations.
4. **Testing tracks:** if the Play account is a qualifying personal account created after 13 November 2023, Google describes a closed test with at least 12 testers continuously opted in for 14 days before applying for production access. Confirm account-specific requirements in Play Console: [Google testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en). This is not a universal Internal Testing requirement.
5. **No public release by default:** Google review, legal approval, adequate trained safety coverage, effective real-user access controls, privacy/deletion and actual device QA all remain prerequisites for a responsible launch.

## 7. Four-hour acceptance checklist

| Item | Evidence needed | Fill in |
|---|---|---|
| Audience | 17–20 direction and no-verification policy reflected accurately; historical documents marked | PASS / BLOCKED |
| Minor/adult safety | Counsel-approved model compatible with no verification; 17-year-old protections enforceable without false claims | PASS / BLOCKED |
| Accounts and data | Approved auth, privacy and withdrawal model, server authorization and cross-user/anonymous tests | PASS / BLOCKED |
| Reports and blocks | Report delivery, reviewed scopes, staff coverage, action/audit and negative tests | PASS / BLOCKED |
| Deletion | Actual in-app and external process, retained exceptions and backups reviewed and tested | PASS / BLOCKED |
| Android | Installable correct artifact, real-device and accessibility checks, signature/hash/manifest verified | PASS / BLOCKED |
| Play package | Accurate listing, rating, Data Safety, privacy/deletion links, signing, applicable child safety and testing rules | PASS / BLOCKED |
| Human approvals | Owner, legal, safeguarding and any applicable school/partner approvals | PASS / BLOCKED |

**Decision rule:** any unresolved real-user safety, privacy, age/minor protection, moderation or legal gate means **NO-GO for real users**, even if a synthetic APK builds. The agent should give separate GO/NO-GO decisions for synthetic demo, real-user pilot, Play Internal Testing and public production.

## 8. Continue beyond four hours if needed

Continue in small tested slices: (1) resolve the no-verification/minor-protection decision with counsel and safeguarding, (2) implement the approved access boundary, (3) establish staffed safety and deletion operations, (4) complete device QA and signing, (5) run the required Play test and obtain review. Do not compress human approvals or Play's testing timelines into an artificial four-hour promise.
