# Three-day playbook — Day 2 safety queue audit slice

## Decision

**NO-GO for student pilot, real-student Internal Testing or public release.** This is one safety slice, not the complete Day 2 acceptance. School eligibility and guardian permission remain unimplemented and the verification endpoint remains 503. No production service, school approval, legal sign-off or staffing is implied. No real student data was used.

## What changed

- Forward migration `20261201000500_audit_safety_queue_reads.sql` retains the existing queue RPC's permission and filtering, and writes one append-only `report_queue_viewed` audit event per successful authorized queue read. It records the moderator's user ID and only status/filter plus returned count in metadata; no report details or reporter identity are copied into that event. The audit write is in the same transaction as the queue call: a failed audit prevents the function returning a successful result. Invalid or unauthorized requests do not create a successful-read audit event.
- New `day2_safety_queue_audit.test.sql` declares 12 synthetic pgTAP assertions for anonymous/unassigned/suspended denials, successful moderator read, restricted audit access and minimized audit metadata. These are written but **not run** on a native Supabase stack in this workspace.
- `API_CONTRACTS.md` documents the boundary. Previously uncommitted Day 1 verification-handler tests, CI change and handoff were preserved.

## Critical remaining privacy and safety gaps

- The existing queue is **global** to any active assigned moderator, not campus-scoped. It returns reporter identity and evidence to that moderator. Campus scope cannot safely be inferred from a self-editable profile campus; trusted staff assignment and authoritative report scope require a separate design, migration and cross-campus negative tests. Do not operate the queue for real students until reviewed and fixed.
- The audit only covers this queue RPC's **successful reads**. It does not prove all report evidence reads, privileged database access, denial attempts or external logs are audited; it is not alerting, tamper-proof off-site storage, or a legally approved retention/deletion system. Deleted or rolled-back transactions do not retain their events. Rate limiting remains as before.
- Demo reports stay on device and do not reach staff. A database queue does not establish delivery, monitoring, a staffed schedule, escalation, notification or response-time promise. No real moderator has been provisioned or trained by this work.
- Account deletion needs careful review: the Edge Function deletes Auth and profile-linked records, but `safety_reports` and append-only audit include identifiers without profile foreign-key cascading. Existing comments that claim no other user tables are inaccurate; retention/erasure, JWT lifetime, backups and justified exceptions need legal review and end-to-end tests. Do not claim complete deletion.
- A full synthetic sign-up → authorized verification → profile → Discover → approved feed → report/block → actual moderator review was **not** performed; verification remains disabled. Moderator report/block SQL already exists, but production delivery and real operation are not established. Human-reviewed privacy policy, external deletion URL and Play Data Safety remain outstanding.

## Actual validation

- `cd apps/mobile && npm run check`: TypeScript, ESLint and **44 suites / 240 tests passed**.
- Disposable PGlite with mocked Auth applied **13/13 migrations**. Synthetic smoke checks verified an unassigned moderator was denied, a provisioned active moderator received one test report and generated exactly one minimal audit event, and a suspended moderator was denied. This is not native Supabase/pgTAP or a complete end-to-end test.
- `npx --yes deno@2.5.6 test --allow-net=127.0.0.1 supabase/functions/verify-school-membership/handler_test.ts`: **3 passed**, local handler/server only. `npx --yes deno@2.5.6 check supabase/functions/verify-school-membership/index.ts` passed. These are preserved Day 1 follow-up changes.
- Full native database reset, committed pgTAP and Edge integration tests were **not run** for this new migration: Docker/Podman/psql unavailable. No physical-device, deletion integration, real notification or deployed-environment test was performed.
- `git diff --check` should be run after final edits. No commit, push or remote deployment was performed.

## Reference guidance, not copied dependencies

- [Discourse review-queue visibility security fix](https://github.com/discourse/discourse/pull/45744) illustrates why queue visibility must follow actual scoped authorization; ChapChap still needs trusted campus scoping.
- [Mastodon user moderation guide](https://github.com/mastodon/documentation/blob/main/content/en/user/moderating.md) describes reporting and block behavior across surfaces; it does not establish those properties here.
- [OWASP logging guidance](https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Logging_Cheat_Sheet.md) informs minimizing, protecting and testing audit logs. No code or dependency was imported.

## Next smallest safe task

Design authorized, independently assigned moderator-to-campus scope and immutable/validated report campus snapshots; fail closed for old reports without reliable scope, and test same/cross-campus queue access and review actions using synthetic identities in a full local Supabase stack. Do not derive trust from student-editable campus fields or enable the queue for real users. In parallel obtain school/counsel approval of deletion/evidence handling and actual trained reviewer coverage.
