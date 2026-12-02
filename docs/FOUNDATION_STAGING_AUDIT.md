# Foundation staging audit and evidence inventory

Assessment date: 2026-12-02. **Not a security certification or approval for real student data.** Source review and partial unit tests only; no project in the connected Supabase account has been confirmed as a disposable ChapChap staging project.

## Project and configuration boundary

- The connected account listed one inactive project called `fatumahs-closet`. Its purpose and contents are unknown. It was not inspected, activated, changed or used for test data. A project must be explicitly identified as disposable and authorized before any hosted inspection, migration, reset, test user or deletion operation.
- `supabase/config.toml` is local-only: signup enabled, email confirmation off, localhost site URL. Do not assume those settings describe a hosted project.
- Hosted client signup now defaults to off and requires `EXPO_PUBLIC_SIGNUP_ENABLED=true` for the UI action. This is **not** a server authorization control: if Supabase Auth signup is enabled, someone with the public endpoint can bypass the client. An authorized administrator must verify/disable hosted Auth signup independently until an approved staging test specifically opts in.
- Hosted Auth configuration, migration history, Edge Function versions/JWT settings, storage buckets/policies, backups and logs were not examined. No hosted E2E or recovery email was sent.

## Current data flows and retention: source-level observations

| Data | Stored or sent | Current deletion / retention observation | Proof still needed |
|---|---|---|---|
| Auth account, email, session | Supabase Auth; native secure storage and web localStorage | Edge Function validates bearer then asks Auth admin to hard-delete the verified caller; local adapter attempts local sign-out | Staging Auth deletion, outstanding JWT behavior, partial-result retry and local clearing |
| Profile, onboarding, consent, preferences, campus | `public.profiles`; user-scoped onboarding/settings RPCs | FK from profile to Auth user has `ON DELETE CASCADE` | Actual deployed constraints; age/guardian consent design, campus-null behavior |
| School verification | `public.verification_challenges` / `private.school_eligibility_drafts`; verification handler is deliberately disabled | Profile-linked rows have cascade references | Validate deployed function and all data/deletion dependencies |
| Text posts/polls, votes, reactions, idempotency | Community tables with moderation; new submissions pending | Author/post/profile FKs cascade on delete | Test feed/block/suspension rules and exact cascade effects, including other participants' interactions |
| Group memberships, blocks, connection requests | Group/membership/block and request tables | Several profile-linked FKs cascade; group author reference can cascade | Test cross-user side effects, notification remnants and real FK graph |
| Notifications | Owner-scoped `community_notifications` with connection triggers | Recipient's rows reference profile and cascade; notices in other accounts may remain after a relationship is removed | Decide whether notices referring to deleted-user activity must be removed; verify trigger behavior and ownership |
| Reports, moderator roles, audit and rate events | `safety_reports`, `private.safety_audit_log`, safety rate events and private moderator table | Report/audit identifiers may persist; audit log is append-only. Moderator membership cascades. Rate events are opportunistically pruned by an RPC, not a guaranteed scheduled retention job | Counsel and owner must approve lawful purpose, retention, access, deletion/anonymization, backup treatment and incident policy before implementation |
| Post media | No `post-media` bucket or upload policy in checked-in migrations; picker remains paused | Edge function lists/removes a user prefix if bucket exists; multi-step cleanup is not atomic with Auth deletion and does not stop concurrent upload | Upload/delete concurrency control, policy review, repeated failure/retry tests and storage E2E **before enabling media** |
| Replies and real-user messages | No current reply or live chat tables; chat adapter fails closed | No live data flow to validate | Separate design, authorization, safety and retention review before enabling |
| Backups and provider logs | Hosted provider / operator configuration not observed | No verified deletion timeline or approved retention rule | Operator/counsel decision, backup scope, restore and expiry tests |

The external `apps/mobile/public/delete-account.html` explicitly has no functional request channel. The app can request a reset email, but the recovery-link exchange and new-password flow are not implemented or tested. No support contact, retention approval, or authorized staging administrator was supplied.

## Authorization test matrix: current evidence and gaps

| Surface | Existing source tests | Status and gaps |
|---|---|---|
| Profile/onboarding | `profiles_owner_rls`, `day5_onboarding_authorization`, optional-campus, consent tests | Covers selected owner/non-owner paths in test source; must run, expand role/consent matrix and hosted tests |
| Posts, polls, blocks | `day9_ugc_authorization`, `day12_safety_centre_authorization` | Selected actor, campus, moderation and block checks; more concurrency and storage cases needed |
| Connections | `day11_community_connections_authorization`, `day12_safety_centre_authorization` | Existing bidirectional block and eligibility tests; no completed cross-campus unification |
| Reports/moderation | `day12_safety_centre_authorization`, `day2_safety_queue_audit`, `moderator_queue_access` | Role denial, audit tests in source; role revocation, contention, pagination and hosted verification remain |
| Notices | `community_notifications` | Owner/list/mark test in source; block and concurrent trigger behavior need multi-session tests |
| Grants/RLS | `foundation_privilege_matrix` | Added 12 metadata assertions; unexecuted. It is **not** a substitute for behavioral access tests |
| Edge deletion | `storage_test.ts` | Five in-memory tests for prefix cleanup and failures/retry. No real Storage/Auth E2E; concurrency not addressed |
| Real-time chat/replies | None (not implemented) | Do not enable without a separate threat model and authorization tests |

This is not the complete allow/deny and race matrix requested. No test result should be inferred from the presence of a test file. The latest merged-main GitHub Actions run [46931554940](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46931554940) successfully started and reset a Supabase stack but **failed** the pgTAP step; detailed failure logs were not retrievable in this environment. Investigate those logs before relying on CI or building an APK.

## Execution record for this branch

- `cd apps/mobile && npm run check`: exit 0; 50 suites / 297 tests passed; intermittent React VirtualizedList `act(...)` warning.
- `npx --yes deno@2.5.6 check supabase/functions/*/*.ts`: exit 0.
- `npx --yes deno@2.5.6 test supabase/functions/delete-my-account/storage_test.ts`: exit 0, 5 tests.
- `npx --yes deno@2.5.6 test --allow-net=127.0.0.1 supabase/functions/verify-school-membership/handler_test.ts`: exit 0, 3 tests.
- `npx --yes supabase@3.4.0 config validate`: exit 0, config valid.
- `npx --yes supabase@3.4.0 test db`: exit 1, `ECONNREFUSED` at `127.0.0.1:54322`; no Docker/stack available. No new pgTAP test was executed.
- Hosted staging E2E: not run; no authorized disposable project identified. Do not run migrations or synthetic writes on an unrelated or production project.

## Reproducible staging gate (after authorization)

1. Owner identifies a disposable test project and authorized admin, explicitly states it contains no real data, approves synthetic testing and identifies a monitored request channel. Confirm scope before any write. Do not paste credentials in chat.
2. Owner or authorized administrator confirms signup closed, email/redirect settings, deployed migration history, function versions, storage policies, project region and backup handling. Compare hosted migration checksums/history with the repo; do not change existing migrations.
3. On a Docker-capable machine use a local test-only stack: `npx --yes supabase@3.4.0 start`, `npx --yes supabase@3.4.0 db reset`, `npx --yes supabase@3.4.0 test db`. These commands reset the **local** stack; never point a reset at a real project. Capture failures, versions and logs without credentials or personal data.
4. After review, apply only approved forward migrations to the disposable project, test two synthetic users plus suspended and moderator identities, cross-user denial, blocks, concurrent actions and deletion. Verify cleanup of all synthetic rows and storage, and record a restore drill. Use supervised test inboxes; never send real student data.
5. Obtain owner/counsel-approved retention and child-safety decisions and verify the real external deletion request channel before any public release. Keep signup disabled at Auth and incomplete features disabled until the evidence is reviewed.
