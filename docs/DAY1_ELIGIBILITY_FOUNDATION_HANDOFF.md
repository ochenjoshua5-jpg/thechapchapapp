# Three-day playbook — Day 1 eligibility foundation

## Decision: NO-GO for real-student signup, school pilot, or public release

This is a **partial technical slice**, not verification, guardian permission or community authorization. No school/legal approval was supplied or inferred; no real student data was collected. Chat and media remain off for real users. Existing community RPCs still lack authoritative membership and guardian-permission enforcement and must not be exposed to real students.

## Current state and changes

- Prior baseline: PR #34 workflow [46626571468](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46626571468) succeeded for quality/RLS and synthetic APK build. Its result predates this uncommitted migration. The existing verification Edge Function still returns 503, and `profiles_verification_stays_pending` remains unchanged.
- New forward migration `20261201000400_school_eligibility_foundation.sql` creates `private.school_eligibility_drafts`: a deliberately **inert** scaffold referencing profile and requested campus, with a coarse age-band allowlist and pending/unrecorded-only status constraints. No real permission or verification can be recorded through it. Its RLS is enabled and forced; PUBLIC, anon, authenticated and service_role have no grants. There are no policies, writers, API endpoints, challenge tokens or eligibility decisions. Privileged database owners can still change schema/data and must be controlled. **Do not populate this table with real student data.**
- `day1_eligibility_foundation.test.sql` adds 12 pgTAP assertions for denial, forced RLS and non-approval constraints with synthetic local users. Its planned assertions are not claimed to have run natively.
- API contracts updated. The two existing untracked playbooks were preserved unchanged. No deployment, commit or push.

## Validation

- `cd apps/mobile && npm run check`: typecheck and lint passed; **44 suites / 240 tests passed**, 0 snapshots; React VirtualizedList `act` warnings occurred.
- Disposable PGlite with mocked Auth applied **12/12 migrations**. Independent smoke checks confirmed no SELECT/INSERT/UPDATE/DELETE table privileges for anon/authenticated/service_role; RLS enabled and forced; attempts to set approval, confirmed guardian permission and an out-of-scope age band failed with SQLSTATE `23514`. This fixture is not Supabase, native pgTAP, Edge Functions, concurrency testing or proof of end-to-end access enforcement.
- Native fresh Supabase reset / pgTAP tests were **not run**: Docker, Podman and psql are unavailable in this workspace. The committed 12-assertion suite needs the real local CI stack.
- No Android QA or real-device test was performed. `git diff --check` to be run after documentation edits.

## Outstanding implementation and human gates

1. Authoritative staff appointment, campus scope, pre-collection guardian-permission process, controller, lawful basis, retention/deletion and school/legal approvals are all pending. An owner-submitted checkbox cannot substitute for guardian permission.
2. No secure random code issuance, hashed-token store, expiry, staff authorization, rate limiting, atomic redemption, transaction rollback, revocation/withdrawal, or concurrency/replay protection exists. The existing historical plaintext challenge table remains inaccessible to clients and is not an approved flow.
3. Existing prototype community RPCs and table grants are **not gated by this scaffold**. Before any real student use, implement and test a server-derived authoritative eligibility decision at every applicable direct grant, RLS policy and security-definer RPC, including safety access and withdrawal. Do not rely on client UI or editable campus values. Define immediate withdrawal/revocation and monitor existing sessions.
4. Need anonymous, own/cross-user, other-campus, expired, replay, concurrent consumption, missing/withdrawn guardian permission, direct-write bypass and positive authorized tests on a complete native Supabase stack. Some are impossible until the workflow exists; this slice does not claim them.
5. App onboarding, report delivery/staffing, legal documents, Play submission and Android device QA remain separate gates. No timeline or public launch promised.

## Reference survey (ten repositories; guidance only)

These are a curated set of relevant projects, not a defensible universal top-10 ranking. GitHub metadata and the linked Supabase/OWASP testing guidance were consulted; the non-Supabase engines were surveyed for their stated scope, not independently security-audited or integrated. No upstream source or dependency was copied into the app.

1. [supabase/supabase](https://github.com/supabase/supabase) — database/RLS architecture; its [pgTAP testing guide](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/local-development/testing/overview.mdx) emphasizes role-specific authorization tests.
2. [supabase/auth](https://github.com/supabase/auth) — authentication and JWT identity; an authenticated identity is not proof of school membership.
3. [theory/pgtap](https://github.com/theory/pgtap) — database assertions for grants, constraints and RLS behavior.
4. [openfga/openfga](https://github.com/openfga/openfga) — relationship-based authorization, relevant to future campus-scoped staff/user relations.
5. [open-policy-agent/opa](https://github.com/open-policy-agent/opa) — explicit policy decisions and testable allow/deny rules.
6. [apache/casbin](https://github.com/apache/casbin) — separation of roles, subjects and resources in access-control models.
7. [ory/kratos](https://github.com/ory/kratos) — identity lifecycle reference; not used to add new login methods.
8. [keycloak/keycloak](https://github.com/keycloak/keycloak) — role and identity administration reference; no dependency added.
9. [OWASP/CheatSheetSeries](https://github.com/OWASP/CheatSheetSeries) — secure token, session and authorization guidance; school-issued codes remain unimplemented.
10. [OWASP/ASVS](https://github.com/OWASP/ASVS) — structured verification requirements and test planning.

Licenses and Expo compatibility must be checked before adopting or copying any dependency. No dependency is added by this slice. No project above makes ChapChap compliant or proves its security.

## Next smallest safe step

Agree the school-controlled pre-collection permission and issuance process with named school and legal stakeholders. Then implement and test a trusted authorization boundary with fail-closed guards on **all** real-user community entry points in an isolated environment, without enabling redemption or real student access until the entire flow and operational gates are reviewed. Preserve a synthetic-only test path without a production override. Run native reset and all authorization suites before proposing deployment.
