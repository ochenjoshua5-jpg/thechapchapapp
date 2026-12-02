# Day 7 — release acceptance (2026-12-01 UTC)

## Decision

**NO-GO for student Internal Testing and public production.** A synthetic-only web development preview is available; this is not an Android release or school pilot approval. Human product, school, legal and safeguarding sign-off is pending. No real student data may be used.

## Actual validation on this branch

| Check | Result |
|---|---|
| `npm run check` | Exit 0: TypeScript and ESLint passed; Jest **44 suites / 239 tests passed**, 0 snapshots. React VirtualizedList `act(...)` warning emitted. |
| `EXPO_PUBLIC_BACKEND_MODE=demo npx expo export --platform web` | Exit 0; Metro exported 25 web bundles and 22 assets. Output is ignored build material, not a production artifact. |
| `EXPO_PUBLIC_BACKEND_MODE=demo npm run web -- --host lan` | Metro bound to `0.0.0.0:8082`; local HTTP `/` returned 200. Browser hydration and clicks were not tested. |
| `git diff --check` | Exit 0 before these handoff documents; repeat after edits. |
| Repo/compiled web scan | Tracked-file search for secret-key-shaped strings and PostgreSQL URLs matched only `docs/APK_PREVIEW_RELEASE.md` and `scripts/verify-standalone-apk.sh` (scanner patterns/examples); service-role assignment and private-key patterns had zero matching tracked files. A bounded scan of exported files found zero files matching the tested secret-key, service-role assignment, private-key and hosted Supabase URL patterns. Pattern scanning is not an exhaustive secrets audit. |
| Storage / Realtime | Text search found no `storage.objects`, `storage.buckets`, `realtime.messages`, or `.channel(` references in app source/migrations. No Storage or Realtime integration test was run; this does not audit a remote project. |
| Database reset / pgTAP / Edge Functions | **Not run**: Docker, Podman and `psql` are absent. Ten migrations exist. Main corrected the ninth migration schema; a forward migration removes client challenge access without deleting records. The Edge Function returns 503 and does not consume challenges. A full Supabase reset and pgTAP run remain required. Recent `main` CI runs 46619321665, 46616943102 and 46616370589 failed. Historical eight-migration results do not validate the current checkout. |
| Android / device / signing | **Not run**: Java/Javac, Android SDK configuration, ADB and a physical/emulated device were unavailable. No APK/AAB was generated or signed in this slice. EAS `demo` is a development-client profile, not proof of a standalone release; no cloud build was requested. An earlier branch's CI preview is documented in `APK_PREVIEW_RELEASE.md`, not a verified artifact of this checkout. |
| E2E and accessibility QA | **Not performed**: no Android device, screen reader, physical keyboard, network simulation or browser automation exercised. Jest tests are not equivalent to end-to-end/device QA. |

## Release blockers and feature gates

1. Design and implement authoritative school membership, age/guardian consent, account restrictions, challenge issuance and atomic single-use verification. Rebuild from scratch and execute anonymous, own-user, cross-user and concurrency tests against a full Supabase stack before considering real accounts.
2. Real-user chat is disabled; no private Realtime chat, trusted age separation or reviewed staffed model exists. Stranger DMs remain prohibited. The reserved gate name is not an implemented server flag.
3. Real-user freeform feed and moderation operations are not ready. School staffing, escalation, reporting, legal evidence retention, adult management and safety controls require implementation and verification. Demo reports never reach staff.
4. No private media bucket/signed reads, storage authorization tests, or media upload are implemented. Stories, video, music and photo upload remain off.
5. Account deletion/withdrawal, safety-evidence handling and backups require end-to-end review; do not promise retention or completion windows not implemented and tested.
6. Confirm controller, school and legal approvals, published privacy policy, data safety answers, target audience and store policy review. No compliance, verification, moderation SLA or store approval is claimed.
7. Complete Android device QA, accessibility, slow/offline recovery, keyboard/safe-area and Reduce Motion checks. Produce and inspect an appropriately signed preview and independently review actual merged manifest; `blockedPermissions` is configuration, not evidence of a finished binary.

## Reproduction (synthetic only)

From `apps/mobile/`: `npm ci --no-audit --no-fund`, then `EXPO_PUBLIC_BACKEND_MODE=demo npm run web -- --host lan`. Use the in-app synthetic demo entry, not real email addresses or real student information. Browser code has no local-Supabase proxy and stays on the fixture adapter. For database testing use a trusted local machine with Docker: from repository root run `npx supabase@3.4.0 start`, `npx supabase@3.4.0 db reset`, and `npx supabase@3.4.0 test db` **after the migration is repaired**; isolate any test data. Edge Function, Storage and Realtime integration tests require separate setup and have not been supplied by this report.

## Files and next step

Follow-up changes: a forward migration removes client challenge access, the verification Edge Function returns 503, and `day2_consent_authorization.test.sql` was replaced with a fail-closed regression suite. The ninth migration is preserved as corrected on main. API contracts and this report updated. Existing deployed databases/functions are unchanged and need separate inspection. Next: run full native Supabase/pgTAP and function tests; design an approved verification workflow and test atomicity before enabling it.

## Follow-up validation

After merging main, a temporary PGlite installation with a mocked Auth schema applied **10/10 migrations** in order on an empty in-memory database. Privileged setting of `verification_status = verified` failed with SQLSTATE 23514; anonymous SELECT and authenticated SELECT/INSERT on the retained challenge table were denied by grants. This is not the Supabase stack, full pgTAP suite, concurrency test, Storage or Realtime validation. A Node handler smoke test (with TypeScript annotation removed, mock `Deno.serve`) returned POST 503, OPTIONS 204 and GET 405; it is not a deployed Edge integration test. After restoring dependencies with `npm ci --no-audit --no-fund`, `npm run check` passed 44 suites / 239 tests, with React act warnings. No credentials, remote database or deployment were modified.
