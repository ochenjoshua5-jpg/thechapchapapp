# ChapChap: three prompts toward a real Android APK

**Goal:** a real, safe community app for the school's intended **17–20 cohort**, with real accounts and real feed content, no demo accounts or fake posts in the real build, and an installable Android APK. The owner wants a **single community without campus selection**, no school/identity/age verification, email and password only, and eventual student-authored posts. No one has established age or school membership in the current app.

**Important:** a working APK is not automatically safe, legally approved or ready for a whole school. A 17-year-old is a minor; a checkbox or self-declaration is bypassable and is not age verification or parental permission. The no-verification decision must not be reversed by the agent. If legal or safeguarding requirements cannot be met under that constraint, keep the affected real-user feature closed and explain the conflict. School membership cannot honestly be promised as enforced without an approved compatible access model.

## How to use

1. Open this repository in Arena. Paste **Prompt 1** into the agent. Answer its concrete questions and provide any approvals it needs. Review its handoff and test evidence before proceeding.
2. Paste **Prompt 2** in the same conversation. It must read the actual output and blockers from Prompt 1, not assume success. Provide explicit permission before it modifies any remote staging project or infrastructure. Do not invite real students until the gates are met.
3. Paste **Prompt 3** after the previous handoff. Explicitly authorize the intended build and specify whether it is synthetic-only or an approved staging/production build. Do not provide signing keys or credentials in chat. Do not publish or distribute unless you separately authorize it.

These are three substantial work sessions, not promises that each can be finished in a fixed number of hours. If time runs out, keep an incomplete feature off, record the exact status and continue next session. Never turn off safety checks just to produce an APK.

## Current starting point (verify again before acting)

- `apps/mobile` is an Expo SDK 58 / React Native app. Existing EAS and GitHub APK profiles are **synthetic previews**, not a production release. The current app package is `ug.chapchap.preview`; the owner must approve any permanent package and signing setup.
- `apps/mobile/src/backend/runtime.ts` imports demo repositories; `FeedScreen.tsx` imports demo catalog data. Demo fixtures can be selected only explicitly; missing/invalid configuration fails closed. The local catalog adapter was partially decoupled from demo data, but **the app is not yet demo-free**.
- Hosted public Supabase URLs are rejected by the current runtime. The local feed/onboarding schema remains campus-based, despite the single-community decision. Do not remove current authorization checks before designing a safer replacement.
- Live user-generated posts, staffed report handling, age/minor protections, hosted access, complete deletion, device QA and production signing are not established. Non-demo chat and notifications are disabled; media, stranger DMs and romantic features remain off.
- Read `docs/DAY1_STUDENT_JOURNEY_HANDOFF.md`, `docs/DAY2_RELEASE_ISOLATION_HANDOFF.md`, `docs/DAY3_RELEASE_READINESS_HANDOFF.md`, `docs/API_CONTRACTS.md`, `docs/PLAY_READINESS_REVIEW.md`, and the current source, migration history and CI. Historical 13–19 school-verification proposals are superseded as product direction; preserve migration history and the fail-closed endpoint until removal is deliberately reviewed.

## People and resources to arrange now

- **You / school representative:** agree on who is eligible, whether the school approves association and how access can work without verification; approve staging and any build/distribution. Provide a real Android phone for QA, without sharing real student data during tests.
- **Legal/privacy and safeguarding reviewers:** assess the 17-year-old cohort, adult/minor interactions, required consent/permission, withdrawal, aging out, privacy, retention/deletion and actual local laws/Play rules. A proposed design is not approval.
- **Safety owner and trained backup:** establish genuine report delivery, queue access, coverage, escalation and removal capability before real-user content; do not promise untested response times. Owner-provided contact `ochenjoshua5@gmail.com` and availability still need actual verification.
- **Backend/security reviewer:** review Auth, grants, RLS, RPCs, trusted scope, abuse controls, deletion and migration/rollback before real-user access. An isolated staging Supabase project and owner-approved publishable client key/URL will be needed. No service-role keys in the client or chat.
- **Android/QA and Play owner:** Android build tools or CI, signing under owner control, one or more real Android devices, Play Console permissions, applicable policy review and any required testing track. Availability, costs and external review timelines are not known.

## Prompt 1 — isolate the real release and settle the access boundary

```text
Act as the lead Expo/React Native and Supabase engineer on this repository.
Work only on the current Arena branch and preserve existing uncommitted work.
Do not commit, push, open or merge PRs, deploy, modify any remote Supabase
project, create credentials, invite users, build an APK or publish unless I
explicitly authorize that action. Never ask me to paste secrets in chat. First
inspect git status, current source, CI, docs/DAY1_STUDENT_JOURNEY_HANDOFF.md,
docs/DAY2_RELEASE_ISOLATION_HANDOFF.md, docs/DAY3_RELEASE_READINESS_HANDOFF.md
and docs/API_CONTRACTS.md; announce the exact files and plan before editing.

Product direction: one school community intended only for ages 17–20, with
no student-selected campus, no demo data in the real release, no school/age/
identity verification, and email/password only. No OTP, magic links, phone,
SMS, school challenges, ID documents or verified badges. A campus choice,
user-editable age, checkbox or email proves neither age nor school membership.
A 17-year-old is a minor. Ask what is needed from the owner, school, counsel
and safeguarding lead; do not claim their approval. If protecting minors or
limiting access cannot be done safely without verification I have rejected,
keep affected real-user access off and clearly report the conflict. Don't use
real student data. No exact birthdates, student IDs, guardian contacts or
precise locations in fixtures or logs.

Implement the smallest safe, build-specific real-release runtime foundation.
Separate demo-only runtime, login, repositories, people, posts, campus data and
synthetic seed paths from the real build graph, retaining clearly labeled demo
behavior in synthetic preview builds. Ensure a release cannot activate the
preview override or silently fall back to demo. A missing, malformed, unknown
or unapproved hosted URL/key or unsupported mode must fail closed; only an
explicitly approved HTTPS endpoint and publishable/anon client key may ever
be configured, never a service-role key. Do not connect a real project until
I authorize it. If a hosted real-user path cannot yet be safely implemented,
make the proposed release path explicitly unavailable, not a fake live feed.

Use actual Metro/dependency-graph and bundle inspection where available,
including non-development/release settings, not just string matching or Jest
mocks. Test no demo entry, fixture imports or silent fallback, absent/rejected
config, unauthorized preview overrides, invalid/public/secret key classes and
old local demo session behavior. Do not delete shared user-scoped storage keys
or real data. If the actual bundle cannot be generated/inspected, say exactly
what remains unverified; do not claim fixture-free status.

Design, but do not weaken, the replacement for the current campus-dependent
onboarding/feed authorization: a single-community server-side scope derived
from Auth and approved trusted policy, with a forward-migration and upgrade/
rollback plan. A self-selected field is not a trusted scope. Preserve existing
RLS/default-deny boundaries until a tested replacement is approved. Keep
romantic matching, stranger DMs, public presence/visitors, precise location,
popularity scores, calls, leaderboards, unrestricted media and real-user chat
off. Do not claim legal compliance or that age or affiliation is verified.

Use Expo, Supabase and OWASP references from docs/THREE_PROMPT_REAL_APK_PLAYBOOK.md
for principles, not copied code. Check license and SDK 58 compatibility before
adding any dependency. Run npm run check in apps/mobile and focused tests,
report exact outputs and warnings, update docs/API_CONTRACTS.md, and create a
Prompt 1 handoff with files, build graphs, fixture evidence, unresolved human
decisions, server gates, rollback and the next smallest safe task. Do not claim
an installable or production-ready APK yet.
```

**Gate before Prompt 2:** the release path either fails closed or has an approved real environment and tested authorization; no hidden demo fallback. Record the unresolved no-verification/minor and school-membership decisions. If these cannot be resolved, continue with synthetic staging only and keep real access blocked.

## Prompt 2 — real feed, moderation and user controls in isolated staging

```text
Continue on the same branch. Read the actual Prompt 1 handoff and my answers;
inspect current git status and do not overwrite prior work. No commits, pushes,
PRs, remote changes, deployment, user invitations or publication without my
explicit permission. Never ask for secrets in chat. Announce your plan and
files. If I have not explicitly approved an isolated staging project, use a
local stack or synthetic tests only, document the blocker, and do not imply a
live service exists.

I want real student-authored posts eventually, but no real student content until
legal/safeguarding requirements, reviewed server authorization and actual
staffed moderation/reporting are ready. If not ready, ask whether a read-only,
moderator-published announcements pilot is acceptable; do not present it as a
feature I already approved. No real-user chat, stranger DMs, media uploads,
romantic matching, presence, visitor counts, location or popularity rankings.
Use only fictional test users and content. No school/identity/age verification,
OTP, phone or SMS. A bypassable self-declaration is not proof of age or campus.

Implement one complete, approved feed/community vertical slice only if its
access and safety model is approved. Use Auth-derived identity and trusted
server-side state; never rely on client IDs, roles, age, scope, consent or
campus. Design a single-community scope without pretending it proves school
membership. Use forward-only migrations; enumerate and test direct table
access, RLS, grants, SECURITY DEFINER RPCs and Edge Functions; default deny.
No public DTO may expose private fields. Never put a service role key in the
client. Rate-limit writes, validate content, use stable cursors and idempotency,
and return meaningful empty/loading/offline/error/retry states. A real empty
feed must remain empty, not fall back to synthetic posts.

For student UGC, implement only with a reviewed moderation policy and genuine
operational capability: pending/approved/rejected/removed states, trusted
reviewer authorization, scoped private queue and minimal audit, report and
block controls, actual report delivery/escalation, abuse handling and clearly
specified deletion/retention. Do not promise a response time, encryption,
school endorsement or legal compliance without proof. If any prerequisite is
missing, leave the feature OFF and implement a safe, testable foundation rather
than bypass it. The disabled historical verify-school-membership function is
not a required product feature; preserve applied migration history.

Test an isolated native Supabase reset and pgTAP plus Deno/Edge tests when the
stack is available: anonymous and unauthenticated, two synthetic users, forged
IDs/roles/scope, cross-user read/write, direct grants/RPC bypass, blocked and
suspended users, applicable approved minor/adult policy, cursor ties/duplicates,
pagination, empty feed, offline/retry, restart, idempotency and rate limiting.
Only test/enable actual create→pending→review→publish→report→block→remove when
staffing and the workflow are approved. Distinguish local mock tests from native
RLS and staged end-to-end evidence. Do not fabricate a passed test if Docker,
staging, permissions or people are missing.

Review delete-my-account and related Auth/profile/posts/reports/audit/backups,
withdrawal and retention; don't claim complete erasure without tested behavior
and legal approval. Keep demo reports clearly on-device and do not claim they
reach staff. Run npm run check, relevant DB/Edge tests, update API_CONTRACTS,
and give a handoff with files, migrations, exact results, test identities only
as fictional labels, deployment/rollback, outstanding operational/legal work and
GO/NO-GO for a real-user pilot. Ask before any remote change.
```

**Gate before Prompt 3:** real-user content requires the approved access model, real moderation operations and positive/negative integration evidence. If they are missing, Prompt 3 may produce only an honestly labeled synthetic or fail-closed test artifact—not a real-user school APK.

## Prompt 3 — QA, build a traceable APK and decide release readiness

```text
Continue on the current branch. Read both handoffs, inspect current source,
git status, feature gates and CI, and verify all claims against actual evidence.
Preserve existing work. Do not commit/push, deploy, invite users, submit to
Google Play or publish without explicit approval. Ask me to authorize the exact
build environment and signing method before starting a local or cloud build.
Never ask me to paste credentials or private signing keys in chat.

Decide what artifact is justified: a clearly labeled synthetic demo APK, a
fail-closed non-demo QA artifact, or a real-user staging/production candidate
only if all access, minor protection, safety, privacy and operational gates
have been approved and tested. A demo or debug-signed build is not production.
Do not label an unavailable/fail-closed app as a working real-user product.

Run full mobile typecheck/lint/tests, isolated fresh native Supabase reset and
pgTAP, and relevant Edge tests where available; give commands, results, versions
and skips. Run staged two-synthetic-account end-to-end tests for every enabled
journey, including fresh/empty feed, restart, offline/retry, duplicates,
permissions, cross-user/scope/RLS bypass, blocked/suspended states, pagination,
moderation and deletion/report delivery where operationally approved. If no
staging, device, staff or Docker is available, mark the corresponding tests
NOT RUN and real-user release NO-GO. Mocks and old CI runs are not proof.

Inspect the actual build-specific dependency graph, bundled JS/assets and APK
for synthetic accounts, fake people/posts/catalog and demo login in the real
release; verify no preview flag can unlock the demo or create a fallback. Use
multiple checks: graph, runtime behavior and artifact inspection, not a single
string search. Verify no secrets in source/bundle/logs, correct approved public
endpoint, restricted storage migration, safe deletion copy and actual report
capability. Check actual merged Android manifest, target API, permissions,
package/version, network security config and signing certificate; don't infer
these solely from app.json. Do not touch unknown live data or remove truthful
demo warnings from a synthetic build.

If I authorize a build and prerequisites exist, create a traceable standalone
installable APK; report source commit SHA, clean/dirty tree, build/CI ID, exact
filename, byte size, SHA-256, package, versionCode, target API, permissions,
signature type/certificate fingerprint and artifact link/expiry. Clearly state
what was actually inspected and tested. Prepare an AAB only with my separate
approval and owner-controlled signing. Never publish without another explicit
authorization. If build tools/signing are unavailable, give a precise blocker;
do not invent a link, hash or successful artifact.

On actual Android devices, or with me following your steps, check install,
launch, small screen, large text, TalkBack, keyboard/safe areas, back navigation,
slow/offline/reconnect, app restart and every enabled journey. Record device
model/Android version and mark unperformed checks NOT RUN. Use fictional data
until real-user gates and consent are approved.

Review current official Google Play target API, UGC, child safety, Data Safety,
account deletion, signing and account-specific testing rules for the actual
product. Draft accurate listing/privacy/deletion/support details only from
verified implementation and owner-provided facts; no fabricated approvals,
ratings, URLs, staffing, response times or 14-day-test completion. Present
separate GO/NO-GO for synthetic demo, approved real-user pilot, Play testing and
whole-school production. Give exact blockers, named roles/resources, next task,
and a truthful delivery link only when an artifact exists.
```

## GitHub references and how to use them

These are relevant high-visibility/official projects, **not proof of a global “best” ranking**. Their patterns are useful; popularity is not a safety audit. No code needs to be copied. Before copying code or adding packages, check the current license, native/Expo SDK 58 compatibility and maintenance status.

| Project | Relevant guidance | GitHub license metadata checked 1 Dec 2026 |
|---|---|---|
| [Expo](https://github.com/expo/expo) | Expo Router, Metro, build configuration and native SDK compatibility | MIT |
| [Supabase](https://github.com/supabase/supabase) | Auth, PostgreSQL RLS, local stack and tests | Apache-2.0; check individual packages |
| [OWASP Cheat Sheet Series](https://github.com/OWASP/CheatSheetSeries) | Authorization, logging, threat modeling and privacy | CC-BY-SA-4.0 |
| [React Native Testing Library](https://github.com/callstack/react-native-testing-library) | User-oriented accessible UI and async tests | MIT |
| [Maestro](https://github.com/mobile-dev-inc/Maestro) | Device-level journey testing | Apache-2.0 |
| [Discourse](https://github.com/discourse/discourse) | Community moderation, scoped queues and reports | GPL-2.0; review copying obligations |
| [Mastodon](https://github.com/mastodon/mastodon) | Feed, block/report and moderation concepts | AGPL-3.0; review copying obligations |
| [Now in Android](https://github.com/android/nowinandroid) | Android testing, architecture and release quality; not React Native | Apache-2.0 |

For the broader 20-project research set, see `docs/THREE_DAY_SCHOOL_LAUNCH_UI_UX_PLAYBOOK.md`. Official Play policy and legal review remain authoritative for their respective decisions; a GitHub repo cannot certify compliance.

## Final definition of “ready”

**A real-user APK is ready only when** the owner, counsel/safeguarding and relevant school decision-maker approve the actual model; no-verification limitations are resolved honestly; server authorization and privacy are tested; the real feed and safety operations work end-to-end with staff; deletion and data handling are approved; the artifact is fixture-free, traceable and correctly signed; real Android/accessibility/network tests pass; and distribution/Play requirements are met. If any of these is missing, the responsible answer is **not ready**, with a specific next step—not a fake demo disguised as a real app.
