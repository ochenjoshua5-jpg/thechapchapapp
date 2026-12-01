# Day 3 release-readiness handoff

**Reviewed:** 1 December 2026, source commit `73593da1dcaab56c8b25a99963c0243b6d98edbb` (Day 2 PR #39). This document is a new uncommitted audit, not an artifact or deployment. Owner decisions: one community without campus selection, intended for the school's 17–20 cohort, no school/identity/age verification, eventual student-authored posts. The prototype does not yet implement that complete direction.

## Decision

| Scope | Result | Why |
|---|---|---|
| Synthetic preview for adult design review | CONDITIONAL — existing demo only, not newly built or device-tested | Synthetic labels must stay; use fictional data; validate the actual artifact and device before use. |
| Real-user staging / two-account E2E | BLOCKED / NOT RUN | No approved isolated hosted environment, scope/eligibility model or remote-project authorization. Local Supabase stack unavailable in this environment. |
| Real-student pilot, including Play Internal Testing | NO-GO | No approved minor protection/access model, operational moderation/report delivery, deletion and privacy, hosted backend, real-device QA or reviewed release artifact. |
| Whole-school cohort / public production | NO-GO | All pilot blockers plus school authorization, capacity/load and Play distribution/review. “Whole school” means only intended 17–20 cohort, not proof of membership or age. |

This is not a guarantee of launch after nine hours. Product, counsel, safeguarding, school, security and operational decisions must happen independently of coding.

## What was verified and what was not

- `cd apps/mobile && npm run check`: typecheck and lint passed, **45 suites / 245 tests passed** on the reviewed source. React VirtualizedList `act(...)` warnings occurred in Discover tests. Unit/component mocks and demo tests do not establish a real backend, live moderation or device readiness.
- `npx --yes deno@2.5.6 check supabase/functions/verify-school-membership/index.ts` passed; `npx --yes deno@2.5.6 test --allow-net=127.0.0.1 supabase/functions/verify-school-membership/handler_test.ts` passed **3/3**, including loopback HTTP. This tests the deliberately disabled endpoint, **not** end-to-end deletion or report delivery, and is not a call for verification.
- Docker, `psql`, `adb`, Java and a standalone Deno executable were not found on PATH in this workspace; Deno above ran through npx. No fresh native Supabase reset, pgTAP or staged multi-account integration ran locally in this session. PR #39 CI run `46703025229` on the reviewed commit passed its quality job, including a fresh Supabase reset and pgTAP; its synthetic APK job was still running at last check. CI database tests do not establish a staged two-account end-to-end journey or operational readiness.
- No Android phone/emulator, interactive browser E2E, TalkBack, manual offline test, build, signing, manifest extraction, APK/AAB scan or school-volume load test was performed. All device checklist items below are **NOT RUN**. No remote Supabase project was inspected/modified, and no student data used.
- `git diff --check` passed before this handoff was created. The handoff should also be checked before a PR.

## Release artifact and demo audit

**No production release artifact exists here to inspect.** No APK/AAB was found at `apps/mobile` depth two; this is not a whole-workspace/artifact-store inventory. No build was authorized or started. Source config says package `ug.chapchap.preview`, app version `0.1.0`, Android versionCode `1`; those are not a verified artifact manifest, actual target API, signing certificate, file hash or download expiry. Existing EAS `demo` profile is a development-client/internal preview; GitHub workflow explicitly selects `EXPO_PUBLIC_BACKEND_MODE=demo` and `EXPO_PUBLIC_ALLOW_PREVIEW_DEMO=true` for a synthetic preview APK. Never describe that APK as a production build.

The app is **not demo-free**: `src/backend/runtime.ts` imports demo auth and repositories; `FeedScreen.tsx` imports `DEMO_CAMPUSES` and `DEMO_INTERESTS`; `ChatConversationView.tsx` imports a demo identity. SQL migration `20261129000200_day3_synthetic_catalog.sql` includes synthetic catalog seeds. Day 2 removed only the local catalog adapter's direct dependency on the demo repository. The UI still has sample campus selection and mock posts in demo. A runtime flag alone is not proof that a bundled graph contains no fixture content. Preserve truthful demo warnings.

`src/auth/config.ts` returns unavailable instead of automatic fallback when local configuration is missing/invalid/unknown. Explicit demo still activates a development demo or explicitly opted-in synthetic preview. Local/private Supabase mode exists, but hosted production URLs are rejected. There is no real release mode or approved real endpoint. A real account empty feed cannot currently be proven: the feed's empty-state UI exists, but no authorized hosted two-account service is available to exercise it.

### Storage and migration

Auth marker `chapchap.demo-session.v1` is native SecureStore / browser localStorage; non-secret app state uses native AsyncStorage / browser localStorage. Demo UGC, connection, chat, safety and notifications use `.demo.v1` keys. The selected-campus key and onboarding/profile/draft prefixes can be shared or user-scoped; do not blanket-delete them. No demo-to-real data migration or key ownership audit has been proved on an upgrade. Build a tested, scoped cleanup that cannot remove real account data; do not silently turn demo content into real posts.

### Secrets, logging, permissions and endpoints — limited source review

A simple local regex scan of **tracked** `apps/mobile/app`, `apps/mobile/src`, `app.json` and `eas.json` for private-key PEM headers, long Supabase secret-key literals and literal service-role-key assignments returned **zero matches**. This is a narrow pattern search, not a complete secret scan, not history scanning, and not a binary/bundle/CI-secret inspection. `EXPO_PUBLIC_` values are public; never put service-role credentials there. A targeted source search for HTTP URLs, service-role tokens and `console.log/warn/error` in non-test app code found no hard-coded external URL or console logging in that limited search; indirect library behavior, errors, network traffic and build config remain unverified. Review the full dependency graph, logs and actual artifact before release.

`app.json` lists no explicit added Android permissions and blocks location, camera, contacts, microphone and several media/storage permissions. This is **not** the merged manifest: libraries/plugins can affect the final manifest. Inspect the generated signed artifact, target API, permission declarations and runtime behavior on Android before release. Config accepts local/native private URLs and rejects hosted URLs; it does not establish hosted service security.

## Staged journey: required, not performed

With explicit authorization and an isolated approved test stack, use **two synthetic accounts** plus authorized moderator, unauthorized user and blocked/suspended states. Record build SHA, project/environment identity without secrets and exact time/results. Do not invite students. Test:

1. Missing/bad settings, explicit preview flag and clean install: release fails closed without demo login, fixture data or network fallback; preview stays labeled. Verify a new authorized account sees an honest empty feed, not synthetic posts.
2. Login/onboarding, session restore and logout; approved versioned consent/permission semantics and withdrawal, forgery/role/scope and 17/18–20 policy cases only after a feasible model is approved. An age checkbox is not proof.
3. Two users: feed isolation, approved visibility, cursor/ties/duplicates, pagination, fresh empty feed, stale cursor, offline/error/retry and restart; inspect direct tables and security-definer RPCs for anonymous, cross-user and cross-scope denial.
4. Only after approved staffing/safeguarding/operational provisioning: create → pending → review → approve/reject → read → report/block → remove; both-direction block, rate limits and idempotency; test actual report delivery, queue scope, audits and unauthorized reviewer denial. Chat and media remain off until independently approved.
5. Only after approved retention/deletion design: test account deletion and recovery behavior, Auth/session invalidation, content, reports, evidence, logs, backups and required external deletion path; record actual retained exceptions and failures.

Until these occur, report delivery and full deletion are not established; demo reports stay on the device. The current deletion copy explicitly warns that related records and backups have not been fully reviewed or tested.

## Android checklist — all NOT RUN

Record actual device model, Android version, artifact SHA-256, package/version, signing certificate and date. Use fictional data and an explicitly labeled synthetic preview unless all real-user gates are approved.

- [ ] **NOT RUN** Install and cold-start; verify version, package, obvious demo label, safe permissions and no unintended external connections.
- [ ] **NOT RUN** Small and normal screens, portrait safe areas, large/max font size and text clipping; touch target and contrast checks.
- [ ] **NOT RUN** TalkBack reading/focus order/roles, feedback/error announcements, modal focus and reduced motion.
- [ ] **NOT RUN** Keyboard on authentication and composer fields, obscured content, password visibility and Android back from screens/sheets/tabs.
- [ ] **NOT RUN** Onboarding, feed/empty/loading, pagination, compose/draft/retry, Discover, connections, report/block, settings and deletion confirmation using synthetic data.
- [ ] **NOT RUN** Restart/background/restore, airplane mode, throttled network, reconnect, duplicate taps, saved draft and retry behavior.
- [ ] **NOT RUN** Verify synthetic reports remain on device; verify disabled chat/media/notifications are accurately disclosed; no real staff response promised.

## Work and resources to finish

1. **Owner + school decision-maker:** obtain permission to represent the school, specify intended cohort and what “school community” means without proof of membership. Decide whether interim read-only announcements are acceptable; owner previously chose student posts as eventual target. No roster or identity verification added by stealth.
2. **Counsel/privacy + safeguarding lead and trained deputy:** approve feasible 17–20 access and minor protections compatible with no verification, cross-age interactions, consent/permission and withdrawal where required, aging out, controller, hosting, retention/deletion and escalation. If requirements cannot be met without a rejected verification method, keep access/features off and report the conflict. Decide actual coverage and report handling, not aspirational SLAs.
3. **Backend/security engineer and reviewer:** implement isolated release entry graph and actual artifact fixture exclusion; approve hosted URL/public key, server-authorized single-community model, RLS/grants/RPC policies, rate limits and tests; provision isolated staging only with owner authorization. Plan rollback and backups. No privileged keys in app.
4. **Moderation operator:** provision and verify delivery, scoped reviewer assignments, logs/audit, response and evidence-handling processes; train deputy and capacity-test before enabling student content.
5. **Android QA:** provide physical phone(s), current SDK/build infrastructure and time to run the checklist and staged two-account tests, then realistic load, low bandwidth and accessibility checks.
6. **Play account owner:** choose package/signing, review actual manifest/target API, accurate listing, content rating, privacy and deletion URLs, Data Safety, applicable child safety and testing-track requirements against current official rules. A production AAB and direct-install APK are different artifacts. No submission without explicit permission.

Time, staffing and infrastructure costs depend on available people and vendor quotas; obtain actual estimates. Any unresolved P0 item keeps real-student access **NO-GO**, regardless of build success.

## Next smallest safe task

Implement a build-selected fail-closed release entry graph and verify its actual dependency graph and bundle have no demo fixtures. Do not enable hosted access or student posts until the separate authorization, safeguarding and operations gates are approved and exercised.
