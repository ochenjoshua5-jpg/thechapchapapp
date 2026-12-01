# Day 1 follow-up — fail-closed endpoint regression

## Scope

PR #36 was merged. Its CI completed fresh Supabase database reset and pgTAP authorization steps successfully before merge. Its Android build result should be checked separately; neither result validates these later uncommitted changes.

Split the intentionally unavailable school-verification function into `handler.ts` and the unchanged `Deno.serve` entrypoint. Add three Deno tests and a pinned `deno@2.5.6` check/test step to the Android workflow. POST always returns 503 without interpreting a supplied identity or challenge; preflight returns 204 and other tested methods return 405. No API, app release gate, deployment, verification result or approval was enabled.

## Tests in this slice

- `npx --yes deno@2.5.6 test --allow-net=127.0.0.1 supabase/functions/verify-school-membership/handler_test.ts`: **3 passed, 0 failed**, including a real loopback HTTP server. This tests the handler and local Deno server only, not Supabase Edge gateway authentication, deployment, or a full stack.
- `npx --yes deno@2.5.6 check supabase/functions/verify-school-membership/index.ts`: passed.
- CI configuration updated but has **not yet run for this uncommitted change**. No native database tests, Android tests, or deployed function tests were run in this follow-up.

## Release status

**NO-GO for real-student signup, pilot or public production.** School-issued hashed challenges, atomic consumption, eligibility and guardian-permission enforcement, revocation, real-student safety staffing, legal/school approvals and full integration tests remain incomplete. Existing community endpoints remain prototype-only; the handler test is a regression guard, not an authorization solution. No commit, push or remote deployment was performed for this follow-up.
