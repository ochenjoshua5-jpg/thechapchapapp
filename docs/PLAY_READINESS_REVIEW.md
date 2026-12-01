# ChapChap Play Store readiness review — 2026-12-01 UTC

## Verdict

**Not ready for real-student Internal Testing or public Play Store release.** This is a technical and operational review, not an independent security audit, legal opinion, Play Console inspection, or device certification. Code reviewed at branch commit `7620d9c` (merged to main as `9862656`). The working tree had no pre-existing changes at review start.

A **historical synthetic-only Android preview APK** is available from [GitHub Actions run 46585006603](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46585006603): download the artifact `ChapChap-v0.1.0-preview-a68e2ab.apk` from the run page, unzip it, and install it on a test Android device if you trust the source. GitHub login/access may be required. GitHub's artifact API reported it unexpired until **2026-12-15 06:18 UTC** at review time. It was built from older commit `a68e2ab`, not the current code; it is a demo with fictional data, is not Play-signed and is not validated on a physical phone in this review. Do not enter real student information. See `APK_PREVIEW_RELEASE.md`; claims there about a current tip or safety contact are historical and superseded by later handoffs. Installing an APK outside Play is different from a Play listing.

## Evidence and limitations

- `apps/mobile/src/auth/config.ts` permits the local Supabase adapter only for local/private network hosts and rejects it for web. No real hosted production mode is demonstrated. Demo sign-in is a local fixture; real verification endpoint returns 503.
- Non-demo chat uses `DisabledChatRepository`. Demo chat is local and fictional. Reports in demo mode are not delivered to staff. Safety SQL exists, but operational coverage and end-to-end delivery have not been established.
- No private media backend or signed reads were established; real-user media and chat stay off. Existing community RPCs do not enforce authoritative school membership or guardian permission (`API_CONTRACTS.md`).
- Latest local `npm run check` previously passed typecheck, lint and 44 suites / 239 tests; React `act` warnings appeared. Mock-auth PGlite replayed 10 migrations, and the current main CI subsequently passed a native Supabase reset and pgTAP run. No Android QA, full deployed function testing, or live student workflow was performed.
- [Main CI run 46622061779](https://github.com/ochenjoshua5-jpg/thechapchapapp/actions/runs/46622061779) on merge commit `9862656` passed its quality/RLS job: mobile checks, Supabase startup, fresh database reset and pgTAP suite succeeded. The Android APK build job was still running at review, so no current build success or artifact is claimed. Several earlier main runs failed; their exact cause has not been verified.
- A fresh `npm audit --omit=dev --json` reported **3 moderate**, 0 high/critical advisories; its suggested Expo downgrade is a major-version change, not an automatic safe fix. Triage affected paths and compatibility before updating. A limited repo/web-export secret-pattern scan is documented in `DAY7_RELEASE_ACCEPTANCE.md`; it is not a comprehensive secret audit or assessment of a deployed environment.
- `app.json` blocks listed camera, contacts, location, microphone and media permissions, but an actual current build's merged manifest has not been inspected. The configured package is `ug.chapchap.preview`, version 0.1.0/code 1; confirm the final package identity before publishing. EAS `demo` is a development-client profile, not a standalone Play release configuration.
- No Play Console, domain, real server, legal approvals, mail delivery or safeguarding staff have been independently verified. `SAFEGUARDING_OPERATIONS.md` contains proposed roles and school naming; do not treat placeholders or assumed school affiliation as appointments or agreements.

## Recommended sequence and acceptance criteria

### 1. Make the technical baseline reproducible — P0

- Complete CI against a clean, isolated Docker/Supabase stack: run `npx supabase@3.4.0 start`, `db reset`, `test db`; capture all test output and fix genuine failures. Test function authentication, permissions and failure paths, cross-user and anonymous denial, revoked sessions, rate limits, concurrency and the current migration upgrade path. Do not test on real student data. Inspect any existing remote database before deploying a forward migration; a Git merge is not a deployment.
- Inspect repository history and actual Android bundles with a secrets scanner, verify storage bucket privacy and Realtime authorization against the intended isolated environment, and audit exposed DTOs, unbounded queries and dependency advisories. Repair React `act` warnings. Make CI block release on failures.
- **Progress:** main CI passed fresh reset and the committed pgTAP suite on `9862656`; function integration, Storage/Realtime where applicable, upgrade path, and additional concurrency tests remain unverified.
- **Done when:** all relevant real-stack positive/negative suites are green on the candidate SHA; storage/function tests or documented not-applicable gates are explicit, and security findings have owners and fixes.

### 2. Authoritative eligibility before real signup — P0

- With school and legal review, define controller, lawful basis and under-18 guardian permission **before collection**. School staff establish age band and approved campus from their own records. Implement expiring, random campus-bound single-use codes stored as hashes; only authorized staff issue them. Derive user identity server-side; atomically consume a challenge and apply approved eligibility in a transaction, with throttling, replay/concurrency tests and minimal auditing. No exact birthdates, raw identity evidence, phone or guardian contact in the app.
- Enforce eligibility, current permission, account status and campus scope on every server operation, not just navigation. Add withdrawal and account restriction handling. Separate adults/minors in any future permitted chat; stranger DMs remain prohibited.
- **Done when:** approved written process and positive, anonymous, cross-user, expired, replay, concurrent redemption, cross-campus, withdrawal and direct-DB bypass tests pass. Keep the current 503 until then.

### 3. Establish a functioning safety service — P0

- Secure named trained moderation coverage, deputy, campus safeguarding liaisons and documented escalation/contact pathways. Ochen Joshua supplied `ochenjoshua5@gmail.com` as safety owner contact; inbox control, real availability and delivery still need verification. No promised response times until staffing/alerting are demonstrated.
- Implement and exercise report delivery, private queue access, reporter protection, server-authorized actions, meaningful audit trails, rate limits, block enforcement, appeals and legally approved evidence handling. Test report/block from every shipped context and ensure suspended users cannot continue. Do not enable real freeform interactions on a demo-only moderation promise.
- If categorized Social, Google Play's child safety policy requires published CSAE standards, in-app feedback, a process for CSAM, compliance and a designated contact; verify all applicable requirements with counsel and Play Console. See [Google child safety guidance](https://support.google.com/googleplay/android-developer/answer/14747720?hl=en). UGC reporting/blocking and moderation requirements also depend on the features shipped: [Play policy](https://support.google.com/googleplay/android-developer/answer/16933379?hl=en).
- **Done when:** a synthetic incident can be submitted, received, acted on, audited and escalated by the actual trained team; negative authorization tests and written operational approval pass.

### 4. Privacy, deletion and legal — P0

- Publish a real privacy policy and community standards; approve data flows, processor/hosting/cross-border arrangements, data retention and safety-evidence exceptions with Ugandan counsel and schools. Make disclosures match shipped behavior.
- Validate full account deletion/withdrawal and applicable backups and exceptions. For account-creating apps Play requires an in-app and external deletion request path; see [Play policy](https://support.google.com/googleplay/android-developer/answer/16933379?hl=en). Complete the Data Safety declaration from actual data flows and third-party SDK behavior, not just the Android permissions list.
- **Done when:** school, controller, legal and safety stakeholders sign the actual documents and test deletion/retention end to end.

### 5. Android testing and signed build — P1

- First build a **fresh synthetic-only standalone APK** from the candidate SHA in the existing GitHub workflow; inspect signing certificate, embedded bundle and merged manifest, and test installation and boot on physical Android devices. Separate the demo build clearly from any real-user candidate. A previous successful build is not evidence for current source.
- Test the synthetic journey and all empty/loading/error states on small and standard screens, large fonts, TalkBack, keyboard/safe areas, rotation where supported, offline and slow connections, failed requests, app restart and Reduce Motion. Check focus order, labels, draft recovery and non-motion feedback. Include automated Android/device and visual regression tests where practical.
- For a Play candidate, prepare a properly signed AAB with a deliberately chosen package and version code, protect signing keys, confirm Play App Signing settings, inspect permissions and target API, and test a Play-delivered build. As of this review Google says new apps and updates target **API 36 or higher**; confirm the actual artifact and the then-current policy before submission: [target API guidance](https://developer.android.com/google/play/requirements/target-sdk).
- **Done when:** reproducible artifact provenance and signing are documented, physical device/accessibility QA passes, and any P0/P1 defects are resolved.

### 6. Play Console and staged rollout — P1

- Owner prepares/verifies Play developer account, correct package identity, store listing, actual screenshots, icon and feature graphic, content rating questionnaire, support contact, privacy/deletion links, target audience and Data Safety answers. Review category and child safety requirements honestly; never claim verification, encryption, staff coverage or compliance without evidence.
- If the account is a personal developer account created after 2023-11-13, Google says a closed test requires at least **12 testers continuously opted in for 14 days** before applying for production access; account eligibility must be checked in Play Console. This is a closed-test production prerequisite, not a universal Internal Testing requirement: [Google testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).
- Begin with adult staff using synthetic data; only consider student Internal Testing after all safety, privacy, consent and school gates are satisfied. Public rollout stays blocked until counsel and Play review pass. Collect feedback and monitor incidents before gradual release.

## Reference patterns, not dependencies

- [Android Now in Android](https://github.com/android/nowinandroid): independent data interfaces, realistic test doubles, screenshot and instrumented tests. Adapt ideas to Expo/React Native rather than copying its Kotlin implementation.
- [Discourse](https://github.com/discourse/discourse) and [Mastodon](https://github.com/mastodon/mastodon): established community moderation and reporting references; use them to inform a tested queue, privacy and review workflow, not as proof that ChapChap has one.
- [Radix Primitives](https://github.com/radix-ui/primitives): accessibility and interaction-state reference for web. Use analogous screen-reader, focus and dialog tests for native components; don't assume a web component library supplies native accessibility.

No third-party code or dependency was copied or added for this review. Check license and Expo compatibility before adopting any library.
