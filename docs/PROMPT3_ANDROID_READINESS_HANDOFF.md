# Prompt 3: Android and real-user readiness handoff

> Historical handoff: the unused release shell and its inspection script have since been removed. Results below describe the earlier state only.

**Review date:** 1 December 2026. **Source:** commit `51b63e638b5f88b124d5b664e434c48ac8d09eb2`; working tree was clean before this documentation change. Prompt 1 and Prompt 2 handoffs were read. The owner requested a full improved APK via GitHub, then explicitly chose **not** to use a synthetic preview and to wait for the real app. No new build, publication, deployment, user invitation or remote project operation was started in this session.

## Decisions

| Artifact / rollout | Decision | Evidence / qualification |
|---|---|---|
| Synthetic demo APK | Not requested by owner; **not built or delivered by this session** | Existing GitHub workflow is synthetic-only; it is not a real-user product. Owner declined using a synthetic preview. |
| Blocked-shell QA APK | Not built | Shell has no login/feed and isn't wired into an APK build profile; no local Java/Android SDK or signing verification available here. The JS graph check is not an APK. |
| Real-user staging or pilot | **NO-GO** | No approved hosted backend, authoritative access/minor safeguards, staff operational model or staged two-user E2E proof. |
| Play testing with real people | **NO-GO** | Same safety/privacy gates apply, plus package/signing, actual artifact, device QA and applicable Play requirements; no submission authorized. |
| Whole-school 17–20 cohort / public production | **NO-GO** | Real feed and release are not implemented; school association and applicable safeguards remain unverified. A self-selected field or checkbox does not establish age or school membership. |

The owner wants a single community, intended ages 17–20, with no school/age/identity verification. A 17-year-old is a minor. Obtain a legal/safeguarding decision compatible with that constraint; if necessary protection cannot be provided without a rejected verification mechanism, keep affected real-user access off and explain the conflict. The owner is willing to consider read-only moderator-published announcements after gates are approved, not proof of a staffed pilot.

## Checks actually run

- `cd apps/mobile && npm run check`: **PASS**, typecheck, lint, **47 suites / 269 tests**. React VirtualizedList `act(...)` warnings occurred in Discover; tests include synthetic/unit mocks and do not establish a live service or actual Android behavior.
- `npx --yes deno@2.5.6 check supabase/functions/verify-school-membership/index.ts`: **PASS**. `npx --yes deno@2.5.6 test --allow-net=127.0.0.1 supabase/functions/verify-school-membership/handler_test.ts`: **3 passed**. This confirms only the intentionally unavailable historical endpoint and local loopback handler, not deployed Edge functions or complete deletion/report delivery. Deno 2.5.6, V8 14.0.365.5-rusty, TypeScript 5.9.2. Node 22.22.3, npm 10.9.8.
- `cd apps/mobile && node scripts/inspect-release-shell.cjs`: **PASS**. Explicit Android `--dev false` Metro export with demo override flags; source map 598 entries with exactly two allowlisted application modules; selected fixture markers absent, expected unavailable-screen copy present, JS size 2,190,025 bytes. This inspects the **separate blocked shell JS**, not an APK, Hermes bytecode, native assets, signing or the default app. The CLI also emitted a separate Expo Router server manifest; this was not a production web bundle audit. The shell test only shows it ignores configuration by not using it; it is not a hosted URL/key validation implementation. Unit tests show no action for several config inputs, not actual installed-app session migration behavior.
- Docker/psql, ADB and Java were not on PATH. No **local** native Supabase fresh reset, pgTAP, device test or staged two-account E2E was run. No isolated remote project has been approved or accessed. The actual report delivery, moderation staffing and full deletion were not tested; demo report copy correctly says on-device only and deletion copy acknowledges incomplete review.
- PR #40 GitHub run `46710118292` for this source SHA: quality job reported **success**, including its native Supabase reset/pgTAP; synthetic APK job **in progress** at last observation. This is CI database evidence, not a full staged two-account feed journey or real operational review. The PR workflow was already running before this session; the owner declined receiving a demo artifact and this session did not trigger a run.

## Artifact, permissions and safety audit

No real release APK/AAB exists here to inspect or deliver. Therefore filename, size, hash, package/version, target API, merged manifest, permissions, network security config, signing certificate, link and expiry are **NOT VERIFIED for a real artifact**. Source `apps/mobile/app.json` lists preview package `ug.chapchap.preview`, version `0.1.0`, versionCode 1 and blocked permissions; source configuration is not proof of the merged manifest or signature. Owner must approve permanent package identity and an owner-controlled signing method. The GitHub workflow builds `assembleRelease` with demo configuration; its actual certificate must be inspected on its resulting artifact rather than assumed. No signing key should enter chat or client code.

Existing `package.json` uses `expo-router/entry` and the GitHub workflow explicitly sets demo mode/preview opt-in. The default app still imports demo repositories and feed fixture data; campus-based onboarding/feed is still present. The isolated shell is not selected by these build profiles. Missing/invalid backend config in existing runtime fails closed absent explicit demo mode; the shell has no backend at all. There is no approved hosted endpoint or real release build graph to scan, so **absence of demo content and no fallback in a real APK remain unverified**. A real empty feed cannot be tested; the announcement parser is unwired. Shared storage keys and demo session migration are not safely reviewed on an installed device; no cleanup or user data was performed.

A limited regex scan of 203 tracked mobile source/config files found zero matches for PEM private-key headers, long `sb_secret_` literals and service-role-key literal assignments. This is not a comprehensive secret scan, history scan, SDK review, log audit, artifact or network traffic inspection. Do not claim the app is secret-free. Verify approved public endpoint and server authorization when a real project exists; public `EXPO_PUBLIC_` values are not secrets.

## Device and end-to-end checklist — ALL NOT RUN

For a later **approved** build, use fictional accounts and record artifact SHA-256, source SHA, model, Android version, date and result:

1. Install and cold launch; confirm correct package, signature, labels, permissions and no unintended network calls. **NOT RUN**.
2. Small screen, large text, contrast, TalkBack focus/roles/live announcements, reduced motion and safe areas. **NOT RUN**.
3. Login/onboarding, keyboard visibility, Android back, logout, background/restart and session restore, as applicable to that build. **NOT RUN**.
4. Two synthetic users in authorized isolated staging: genuine empty feed, approved scope, pagination/ties, duplicates, restart, offline/retry, cross-user and forged role/scope attacks; direct table and RPC bypass; blocked/suspended/withdrawn behavior. **NOT RUN**.
5. Only once legal/safeguarding/staffing approve: report delivery, assigned moderator scope, content review/removal, block and deletion across Auth/content/reports/audit/backups and retention exceptions. **NOT RUN**.

## Official Play policy review — verification required before submission

- **Target API:** Google says new Android phone apps and updates must target Android 16/API 36 or higher from 31 August 2026, subject to listed device-category exceptions. Inspect the actual release artifact and current policy at submission: https://support.google.com/googleplay/android-developer/answer/11926878?hl=en
- **User-generated content:** policy describes terms, ongoing moderation and applicable in-app reporting/blocking requirements. Determine actual applicability for the shipped product and complete the workflows first: https://support.google.com/googleplay/android-developer/answer/18265346?hl=en-GB_ALL
- **Child safety:** Google lists published standards, in-app feedback, CSAM response, relevant legal reporting and a safety point of contact for social/dating apps; the account owner and counsel must confirm applicable obligations and operational readiness: https://support.google.com/googleplay/android-developer/answer/9878809
- **Data Safety:** declarations include data handling by SDKs; draft answers only after tracing actual shipped network flows: https://support.google.com/googleplay/android-developer/answer/10787469?hl=en
- **Account deletion:** apps that allow in-app account creation must provide an in-app deletion path and web resource where users can request deletion; legitimate retention exceptions must be disclosed: https://support.google.com/googleplay/android-developer/answer/13327111?hl=en
- **Signing:** Android APKs require signatures; Play App Signing and an upload key are distinct for AAB distribution. Owner controls signing; do not expose private keys: https://developer.android.com/studio/publish/app-signing
- **Account-specific tests:** personal developer accounts created after 13 November 2023 must meet Google's closed-testing requirement of 12 opted-in testers for 14 continuous days before applying for production access. Confirm the actual account type and current Play Console requirements; this is not an assertion that testing occurred: https://support.google.com/googleplay/android-developer/answer/14151465?hl=en

These sources are policy guidance, not legal advice or approval. Families-policy applicability and the correct target-audience declarations require review for the actual app and jurisdiction; do not equate all 17-year-olds automatically with a particular Play Families definition.

## Draft release materials — NOT FOR PUBLICATION

- Listing: **ChapChap** — planned community experience for the intended 17–20 cohort. No feature claims until a working release exists; do not assert a school partnership or student-only enforcement without verified facts.
- Privacy policy, data controller, hosting/cross-border details, retention and external deletion URL: **not approved or supplied**. Data Safety answers: **not determined** until actual data flows and SDK behavior are verified.
- User-provided safety contact: Ochen Joshua, `ochenjoshua5@gmail.com`; mailbox control, staffing and response coverage are **not independently verified**. Do not publish a service commitment based on this record alone.

## Next owners and resources

1. **Owner + authorized school representative:** document school association and cohort scope and authorize a named isolated staging project separately. Resolve whether a read-only announcement pilot is approved after safeguards; don't infer membership from email/campus.
2. **Counsel/privacy + safeguarding lead and trained deputy:** settle minor/adult safeguards and no-verification compatibility, consent/permission/withdrawal, moderation coverage, evidence retention/deletion and escalation. If incompatible, keep the feature off and return the decision to the owner.
3. **Backend/security + mobile:** build a real single-community server authorization model, RLS/grants/RPC negative tests, separate fixture-free build graph, actual feed, staffed report handling and tested deletion. Do not treat the static shell or unwired parser as completion.
4. **QA/Android/Play owner:** approve build environment and signing, supply Android device and staged two-account environment, inspect actual artifact, test performance/accessibility, complete accurate listing/Play declarations and required testing. Separate user authorization is needed before build/distribution/publication.

No fixed three-hour session or number of prompts can guarantee these human, engineering or external-policy milestones.
