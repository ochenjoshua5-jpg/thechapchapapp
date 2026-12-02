# ChapChap | The real-student readiness workbook

**Four prompts. Four gates. One honest decision.**
Review date: 2 December 2026 · Repository: `ochenjoshua5-jpg/thechapchapapp` · Assessment of merged PR #42.
**Current verdict: NOT READY for real student data.** A working APK is not proof of safety, privacy compliance, moderation coverage or a reliable backend.

## 01 | The honest app review

### What is already there
- Email/password Supabase adapters and onboarding, with a self-attested age/consent step; school membership verification is deliberately disabled.
- Campus-scoped discovery and explicit Mukwano request, accept and decline flows; server-side block/report functions and a private Safety Centre.
- A role-gated moderator queue and audited report actions in code. It needs provisioned, trained moderators and real operational coverage. It currently lists up to 50 open reports without pagination.
- Text posts and polls use server-side moderation states; new live submissions are pending, not automatically public. Demo-created content is local. Real chat, replies and photo upload are **not implemented**.
- An account deletion function, policy/delete page drafts, a Supabase notification adapter, and a GitHub Android workflow. These are foundations, not evidence of a production-ready service.

### The release blockers
1. **Children & consent:** age is self-declared; no established guardian-consent workflow or approved school eligibility process. Uganda's Act contains specific child-data provisions; the 2021 regulations discuss age ascertainment and consent. An appropriate lawful pathway requires Ugandan legal advice, not an AI declaration. [1, 2]
2. **People & safeguarding:** no verified staffed review schedule, safeguarding lead, incident escalation, child-safety reporting process, or monitored support channel. Tools do not replace people. Google Play's UGC and, where applicable, Child Safety Standards impose ongoing requirements. [3, 4]
3. **Privacy & deletion:** external web page cannot receive a deletion request; deletion of safety records, audit identifiers, backups and concurrent storage operations is unproven. Set policy with counsel before changing retention or deleting safety evidence. [5]
4. **Backend security:** no verified hosted end-to-end environment, exhaustive RLS/RPC/storage/role-denial matrix, migration history audit, restore drill or monitoring evidence. SQL tests could not run locally. The merged-main GitHub run started and reset a local Supabase stack but its pgTAP step failed; the specific failure could not be retrieved in this environment. Supabase advises evaluating grants, RLS, privileged function authorization and storage separately. [6]
5. **Release build:** live web export contains demo fixture strings and the literal `sb_secret_` validation prefix (not itself a secret); zero-literal acceptance failed. Package is `ug.chapchap.preview`. Signing continuity and hosted/native behavior need verification. The production APK and Play listing are not approved.
6. **Product correctness:** optional campus onboarding conflicts with campus-dependent services; group join/leave and unified cross-campus connections remain unfinished. Password-reset request does not yet provide a full recovery flow. Live notifications cover only some connection events. Consent, block and moderation checks must not be loosened to make features appear finished.

**Decision box**
[ ] Prototype / synthetic-only testing  [ ] Controlled adult-only test, subject to review  [ ] Real-student launch approved by accountable humans
Owner: __________________  Safeguarding lead: __________________  Legal reviewer: __________________  Date: __________

## 02 | How to use the four prompts

Run them in order, on the current Arena branch. After each prompt, review its report and PR before proceeding. Require exact tests, evidence, outstanding risks and explicit “not tested” notes. Use only synthetic data until the legal, school and safety gates are signed off. Database changes must be new forward-only migrations. Never paste service-role keys, keystores, passwords, student records or real reports into chat or public issues.

## PROMPT 1 | Build a defensible foundation

**Outcome:** a tested private staging backend with account lifecycle and authorization evidence.

> Continue on this branch. Audit the current Supabase migrations, grants, RLS, SECURITY DEFINER RPCs, Edge Functions, account status, consent, block rules and the actual hosted configuration; do not assume a feature or schema exists. Use only synthetic test accounts and a disposable test project. Create forward-only migrations as needed. Add a complete automated allow/deny matrix for anon, two different users, suspended users, blocked pairs and moderators, including concurrency and privilege escalation. Validate deletion across Auth, profile, posts, relationships, notifications, storage and every existing dependent table; design retryable cleanup and prevent upload/delete races. Document safety evidence and backup retention as unresolved until owner and counsel approve a policy. Verify a functional external deletion-request pathway without inventing a support address. Test recovery links and complete password reset if it can be done securely. Run mobile checks, Deno tests, full pgTAP on a real local Supabase stack, and hosted staging E2E; report exact results, untested areas and a data-flow/retention inventory. Keep signup and unsafe features fail-closed until proof exists.

**Acceptance evidence:** test matrix + migrations + reproducible staging run; no real data; deletion partial failures are visible and retryable; backup/evidence decisions and operator contact recorded.
**Owner must supply:** disposable project, approved retention decisions, monitored request channel and authorized administrator. Never share credentials in chat.

[ ] Done  [ ] Blocked  Evidence / PR: __________________________________

## PROMPT 2 | Make safety operational, not just a screen

**Outcome:** humans can safely receive, review, escalate and respond to reports.

> Audit the existing reporting, blocking, moderation queue, suspension and auditing paths against every currently enabled user-generated-content surface. Preserve bidirectional block and account-status checks, audit privileged reads and decisions, and add pagination and role-revocation tests to the queue. Implement only evidence-backed improvements with forward-only migrations; do not auto-approve content or claim a guaranteed response time. Prepare draft community rules, child-safety standards, a reporting and escalation playbook, incident triage, on-call coverage and moderator training/checklists, including where suspected child exploitation is reported under counsel-approved local procedures. Provide distinct in-app report and block controls and verify them on real device layouts using synthetic accounts. Identify any legal, staffing and policy decisions requiring the owner; do not present generated drafts as approved policy or store compliance.

**Acceptance evidence:** denied access tests, audit trail, queue demonstration with more than 50 reports, tested block/suspension behavior, and named accountable responders with approved operational coverage.
**Owner must supply:** safeguarding lead, moderators, monitored contact, school liaison and legal approval. $0 hosting does not make staffing free.

[ ] Done  [ ] Blocked  Evidence / owner decision: _________________________

## PROMPT 3 | Finish only the features the pilot actually needs

**Outcome:** one consistent, explicitly approved pilot scope with safe default settings.

> First inventory existing feed, discovery, connections, media, notification and chat code and migrations. Ask the owner to choose the smallest pilot scope and whether campus separation must remain. For included features only, implement and test the entire path: opt-in and authorization, UX loading/empty/failure states, moderation, blocks, suspension, idempotent retries and accessibility. Group joins need server-authorized membership; live posts need an operational review/publishing policy. If replies, photo uploads or accepted-Mukwano chat are selected, design and test their separate privacy, RLS, Realtime and moderation threat models first, including denied third-party reads, block-after-subscription, abuse reporting, retention, concurrency and safety review; leave them disabled until those tests and human sign-off pass. Do not enable auto-approval, cross-campus access, media or chat simply to satisfy UI requests. Validate optional campus end-to-end or explicitly keep campus-required flows closed. Complete live notices and unread badges only for the events actually implemented. Use synthetic users and report limits honestly.

**Acceptance evidence:** feature-by-feature decision table, demo/live parity tests, privacy tests for every new surface, mobile and device QA, and documented “off” switches for deferred features.
**Owner must decide:** pilot audience, campus policy, features and acceptable review workflow.

[ ] Done  [ ] Blocked  Pilot scope: ______________________________________

## PROMPT 4 | Prove the release candidate and document the decision

**Outcome:** a traceable build, verified test evidence and a human go/no-go decision.

> Re-audit the merged app and all prior blockers. Cleanly separate demo fixtures from live builds; scan web and APK outputs for fixture payloads and actual credentials, distinguishing harmless rejection literals from real secret material. Run npm ci, mobile checks, full pgTAP on a fresh local stack, Deno checks/tests, hosted synthetic E2E, dependency and artifact security scans, and native Android/device accessibility and offline tests. Verify signing and upgrade behavior without changing an established package ID or exposing keys. Build a GitHub Actions APK artifact for synthetic preview and document its commit, signing mode, expiry and download steps; only build a live candidate after owner configuration and staging approval. Verify public privacy and external deletion resources, Play Data Safety/target audience answers, child-safety requirements where applicable, retention and incident procedures. Deliver a release evidence matrix with exact commands/results, unresolved risks and named sign-offs. Never claim certification, legal compliance, zero cost, zero risk or real-student readiness without evidence and human approval.

**Acceptance evidence:** traceable tested artifact; fresh RLS and hosted-test logs; verified support and deletion paths; signing/upgrade test; signed decisions from legal, security, safety, school and product owners.
**Owner must supply:** project configuration, original signing key or new package ownership decision, Play Console, verified contacts and sign-offs.

[ ] Done  [ ] Blocked  Build / decision: __________________________________

## 03 | Download the app from GitHub

The merged-main workflow run https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46931554940 **failed its pgTAP step** and skipped the APK build; no current artifact was produced. Investigate and fix the failing database tests, then rerun. When a run succeeds, open it → **Artifacts** → download the APK ZIP → extract the APK. GitHub requires sign-in and repository read access. The workflow sets a 14-day retention period. [7] If the run fails or is still running, no current APK exists yet. This build defaults to **demo-preview**; do not enter real student data. Its release bundle hides the Preview Demo Mode login button under the current `__DEV__` guard, so installability does not prove an interactive demo. Without a stable configured signing key, future APKs may not upgrade an installed version.

An older successful artifact is available from https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46923285285 until its listed expiry of 16 December 2026, subject to GitHub availability. It predates the latest merge and must not be mistaken for the current app. The owner can later run Actions → Android APK → Run workflow with a reviewed profile and configuration; a hosted live profile is not a production approval.

## 04 | Sources & evidence

1. Uganda Data Protection and Privacy Act, section 8: https://ulii.org/akn/ug/act/2019/9/eng@2019-05-03/source
2. Uganda Data Protection and Privacy Regulations 2021, regulation 11: https://pmlawhub.com/wp-content/uploads/2025/12/Data-Protection-and-Privacy-Regulations-SI-No-21-of-2021-Uganda-1.pdf ; PDPO registration guidance: https://pdpo.go.ug/media/2022/01/20102021105143-Registration_Classification_and_Guidance_Notes.pdf
3. Google Play UGC policy: https://support.google.com/googleplay/android-developer/answer/9876937?hl=en
4. Google Play Child Safety Standards: https://support.google.com/googleplay/android-developer/answer/14747720?hl=en
5. Google Play account deletion requirements: https://support.google.com/googleplay/android-developer/answer/13327111?hl=en
6. Supabase RLS guidance: https://supabase.com/docs/guides/database/postgres/row-level-security ; Edge Function authorization: https://supabase.com/docs/guides/functions/auth
7. GitHub artifact download guidance: https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts

Repository evidence: `LAUNCH_SETUP.md`; `apps/mobile/src/chat/disabledRepository.ts`; `apps/mobile/src/auth/config.ts`; `apps/mobile/src/components/auth/AuthMethodPicker.tsx`; `supabase/migrations/20261129000600_day9_safe_ugc.sql`; `supabase/functions/delete-my-account/`; `.github/workflows/android-apk.yml`. Verification status is time-specific; revisit before acting. This workbook is planning support, not legal advice or a certification.
