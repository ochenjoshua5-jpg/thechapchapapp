# Pilot safety and release evidence — draft, not approved

Updated 2026-12-02. **Decision: NO GO for real users.** Proposed product scope is not owner approval, legal advice, store certification, or evidence of a staffed service. All tests below are synthetic only. Existing documents can contain historical assumptions; this file records the current known gates.

## Provisional smallest path toward the full app

Maintain campus separation; do not infer permission to cross campuses. Suggested pilot is a supervised, synthetic-only preview of profile/onboarding, campus discovery and connections, text/poll submissions with human review, safety controls and existing connection notices. Expanding beyond that requires independent sign-off and evidence. Optional campus onboarding does not imply campus-required feed/discovery can safely operate without one; keep those flows closed for campus-null profiles until tested end-to-end.

| Surface | Existing code / behavior | Provisional decision and gaps |
|---|---|---|
| Feed text and polls | `src/ugc`, `FeedScreen`, day9 migration: writes start pending and approved-only campus feed | Synthetic preview only. No operational publishing policy or approved moderation/publishing interface verified; do not auto-approve. Verify status, consent, campus, blocks, idempotency and all states against a running database. Feed exposes report, with optional block inside report; separate standalone block control at this surface is not verified. |
| Discovery/groups | `DiscoverScreen`, day7 migration and local repository | Synthetic preview only. Report UI exists; independent point-of-use block not established. Verify membership authorization, visibility, blocked pairs and campus/null cases. |
| Connections | `MukwanosScreen`, `src/connections`, day11/day12 migrations | Synthetic preview only. Distinct report and block components exist. Validate bidirectional blocks, eligibility, suspension and concurrency on live database and device. |
| Notifications | `src/notifications`, notifications migration | Existing connection-triggered notices only; audit exact events and unread behavior; avoid claiming unsupported events. Verify owner isolation and deletion effects. |
| Photos / media | picker dependencies; no checked-in bucket/upload policy | Disabled; separate RLS/storage, moderation, abuse, retention, retry and concurrent deletion tests required before enablement. |
| Replies | no live replies implementation | Disabled; requires separate privacy, reporting and moderation design. |
| Live chat | `src/chat/disabledRepository.ts`; demo implementation | Disabled; requires separate Realtime/third-party denial, block-after-subscription, retention, abuse and safety review before enablement. |
| Moderation | `src/moderation`, day12 and later queue migrations | Queue currently returns at most 50, no cursor/pagination. UI warns of truncation; this does not meet the >50 report acceptance test. Queue successful reads and content inspection call audit helpers; verify all decisions and revocation on real DB. Queue has global role scope, not proven campus-scoped. |

A client build switch is not a database access control. Signup UI defaults off but Auth must be separately disabled on the actual hosted project. Existing demo/live differences require a complete parity and bundle isolation review; do not enable deferred surfaces by setting client flags alone.

## Proposed community rules — subject to owner and counsel review

Treat others respectfully. Do not harass, threaten, discriminate, impersonate or share sexual content, exploitation material, personal information or unwanted contact. Report concerning content and block users without needing to file a report. The service is not monitored continuously or an emergency service; people in immediate danger should use locally verified emergency services or a trusted adult. Enforcement and appeals must be decided and staffed before real use; do not promise a response time.

## Draft child-safety and incident playbook

1. **Before opening:** owner appoints a safeguarding lead, trained moderators, backup on-call responder and school liaison; records verified out-of-band contacts and coverage intervals. Appoint a privacy/legal decision-maker. Run a coverage drill and a procedure for an unstaffed interval; if there is no cover, keep real-user submissions closed. Hosting cost does not cover staffing.
2. **Intake:** use individually assigned least-privilege accounts. Check queue and monitored external contact under the approved rota; record time received and minimal incident ID in a restricted incident register. No automated urgent alert has been established. Current queue truncation prevents reliable complete intake and is a launch blocker.
3. **Triage:** identify immediate danger, possible child sexual exploitation/grooming, self-harm, threats and harassment; preserve minimal context without sharing into personal channels. Escalate urgent/uncertain cases to the safeguarding lead through a verified out-of-band route. Do not promise instant response or conduct an investigation yourself.
4. **Suspected child exploitation:** do not download, reproduce or circulate suspected exploitation imagery. Restrict access and follow a counsel-approved, locally verified preservation and referral procedure. The safeguarding lead determines the appropriate mandated or voluntary referral, including relevant local child-protection or law-enforcement authority, and any school/guardian notification subject to safety and counsel guidance. No referral address or legal duty is asserted here without confirmation.
5. **Decision:** authorized moderator follows approved human review policy; use available actions only, record rationale and escalation in the approved restricted register, and confirm audit entry. Avoid promising that the reporter will receive an individual response. Provide a separately approved appeals process and monitored contact.
6. **Handoff/closure:** record owner, next action, escalation outcome and follow-up in a restricted system. Apply counsel-approved retention, legal holds and disposal rules, including backups; those rules are not yet specified. Revoke access promptly and validate server denial. Review incident lessons without exposing evidence unnecessarily.

### Moderator training / shift checklist

- [ ] Complete safeguarding, confidentiality, secure handling, bias, escalation and appeal training; pass a synthetic scenario drill.
- [ ] Verify own account and current assignment, coverage and backup; never share accounts.
- [ ] Verify queue, truncation and monitored contact; escalate technical failures and pause intake if coverage is unreliable.
- [ ] Triage, avoid unnecessary copying, record decision and follow-up, use confirmation before suspension/removal.
- [ ] Handoff unresolved work; check role revocation and incident access during offboarding.

## Release evidence and outstanding sign-offs

| Gate | Evidence / current status |
|---|---|
| Mobile | `cd apps/mobile && npm run check`: 50 suites / 299 tests passed on this working tree, including mock 50-item truncation and action-error/recheck UI tests. Not real-device QA. |
| Database | Prior `npx --yes supabase@3.4.0 test db` failed ECONNREFUSED locally (no Docker stack); merged-main CI run 46931554940 failed pgTAP. No fresh passing full RLS test, >50 pagination demonstration or role-revocation database test. |
| Hosted | No authorized disposable project identified; no hosted synthetic E2E, actual Auth settings or recovery/deletion link verified. |
| Deno | Prior Deno check passed; 5 mocked deletion-storage tests and 3 verification tests passed. Mock retries do not prove deletion race safety or durable operator retry. |
| Build / signing | Prior artifact in run 46923285285 predates merged changes and is not a tested current candidate; expiry 2026-12-16. Latest merged-main run failed pgTAP and produced no APK. Signing identity and upgrade compatibility unverified. |
| Supply chain / bundle | Fresh `npm ci`, dependency/security scans and live web/APK fixture and credential scans not completed for this change; previous live bundle isolation scan failed. No conclusion about absence of secrets. |
| Native / offline | Real-device layout, accessibility and offline/upgrade tests not run. |
| Public resources / Play | External deletion contact not established; privacy text, Data Safety, target audience, child-safety statements and Play Console not verified. |
| Human decisions | Safeguarding lead, moderators, monitored contact, school liaison, staffing coverage, legal/privacy, school, security and product sign-offs not supplied. Retention was described as approved, but actual periods/rules were not supplied. |

Before a release decision: record exact commit, CI run and artifact hash/signature/expiry, rerun clean install and all tests, inspect device behavior and bundle contents, validate project configuration and complete supervised synthetic staging, then obtain written sign-offs from named legal, security, safety, school and product owners. Owner also must establish package ownership/original signing key handling and Play Console access without sharing keys in chat.
