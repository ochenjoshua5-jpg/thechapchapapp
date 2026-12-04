# ChapChap setup and launch checklist

**Not approved for go-live yet.** Pass 2 implements private chat, post replies, photo uploads, reply reports, safety-update notices, paged moderation, and owner-scoped account deletion, and the production bundle is clean of demo markers. Nothing in this branch has been applied to a hosted Supabase project or deployed. The steps below prepare a private test deployment. They are not a production launch. Complete the device QA, legal, safety-operations, and Play policy steps in section 6 first.

Pass 2 implementation and verification details are in `docs/API_CONTRACTS.md` (section "Pass 2").

## 1. Create a private test backend

1. Create a Supabase project for testing. Record its project reference, HTTPS URL, and **publishable/anon** key. Keep database passwords and secret or service-role keys out of Expo, Netlify, Vercel, GitHub variables, the repository, and chat.
2. **Email:** keep email confirmation and password reset **on**. Configure SMTP in the Supabase dashboard to use the operator's Gmail account. The app password is entered only into the Supabase dashboard by the operator. Never put it in the repository, an `EXPO_PUBLIC_*` variable, or a chat.
3. Link and push migrations only after review. **This is a remote change and needs explicit confirmation first.** Check the project state before pushing:
   ```sh
   npx --yes supabase@3.4.0 login
   npx --yes supabase@3.4.0 link --project-ref YOUR_PROJECT_REF
   npx --yes supabase@3.4.0 db push --dry-run
   ```
   Review the dry-run list. The live project currently has only the first five migrations (through `20261129000500_day7_community_discovery.sql`). The dry run must list 18 pending migrations, from `20261129000600_day9_safe_ugc.sql` through `20261206000300_reply_reports_daily_question.sql`. If it lists anything else, stop and check first. Do not run the push until the project state has been reviewed and explicitly approved.
4. Confirm in the dashboard that the `post-media` bucket exists, is private, has a 5 MB limit, and allows only JPEG, PNG, and WebP. Confirm Realtime is enabled for the project and that `realtime.messages` has the chat policy.
5. Assign a moderator with the audited RPC from a trusted administrator session, replacing the UUID. See `docs/SAFETY_MODERATOR_BOOTSTRAP.md`:
   ```sql
   begin;
   select pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
   select public.assign_safety_moderator('REPLACE-WITH-USER-UUID'::uuid, 'moderator');
   commit;
   ```
6. Configure a monitored safety inbox in `EXPO_PUBLIC_SAFETY_EMAIL` for each build. Without it, the Safety Centre and Settings show that no contact address is configured.

## 2. Environment variables

| Variable | Where | Value for production | Notes |
| --- | --- | --- | --- |
| `EXPO_PUBLIC_BACKEND_MODE` | Netlify, Vercel, EAS `production`, CI | `supabase` | Exactly `supabase`. Preflight fails otherwise. `eas.json` production now sets this. |
| `EXPO_PUBLIC_SUPABASE_URL` | Netlify, Vercel, EAS, CI | HTTPS URL of the test project | Public. |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `EXPO_PUBLIC_SUPABASE_ANON_KEY`) | Netlify, Vercel, EAS, CI | publishable/anon key | Public. Never a secret key. |
| `EXPO_PUBLIC_SAFETY_EMAIL` | Netlify, Vercel, EAS, CI | monitored safety inbox | Public address, shown in Safety Centre and Settings. |
| `EXPO_PUBLIC_DEMO_AUTH`, `EXPO_PUBLIC_ALLOW_PREVIEW_DEMO` | must be **unset** on production | — | Preflight fails if present, even when empty or false. |
| `CONTEXT`, `BRANCH` | Netlify (set automatically) | `production`, `main` | Used by preflight for production deploys. |

Edge Function credentials are provided by the Supabase runtime. Never copy them into any variable listed above.

## 3. GitHub Actions secrets and variables

Secrets (Settings → Secrets and variables → Actions → Secrets):

| Name | Purpose |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | Android signing. All four must be set together. Keep the keystore backed up offline. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Public project configuration for a manual `supabase-live` APK. Variables with the same names are also accepted. |
| Supabase keep-alive secrets (as named in the workflow) | Scheduled keep-alive. Free-tier behaviour is not guaranteed. |

Variables: none are required for Pass 2. `EXPO_PUBLIC_SAFETY_EMAIL` may be provided as a variable for the live build if the workflow is extended; it is not wired in CI yet.

Known workflow behaviour to decide before release:
- Pushes and pull requests to `main` build a **demo** APK (`EXPO_PUBLIC_BACKEND_MODE=demo`). That is intentional for internal testing, but such an APK must not be distributed as a real-user build.
- Only the manual `supabase-live` profile builds the real-account APK.
- The Android package is still `ug.chapchap.preview`. Decide the production package name and signing ownership before any Play upload, because changing it creates a different app.

## 4. Web deployment

- **Netlify** is the production host. The `[context.production]` command runs preflight, export, and the bundle scan, and it fails closed on demo markers. Non-production deploys have no demo flags.
- **Vercel** (`vercel.json`) exports the same app. It now rewrites client routes to `index.html`, so deep links such as `/discover` open. Vercel does not run the preflight or scan steps; treat it as a preview host until those are added.
- Deploying either host is a remote action and needs explicit confirmation.

## 5. Manual device QA (required before any release)

Run on a disposable test account on each device class (one Android phone, one iPhone or iOS simulator, one desktop browser). Record results in the release notes.

Accounts and access
- [ ] Sign up with a new email. The screen does **not** show the "check your email and then sign in" message (PR #48), and the confirmation email arrives and its link works.
- [ ] Password reset sends an email and the new password signs in.
- [ ] Sign out and back in; the session is restored or a clear sign-in prompt appears (no infinite loading).
- [ ] An account without a campus can still see the feed, Mukwanos, and Discovery.

Feed, replies, and photos
- [ ] Feed shows only approved posts. Empty and offline states are honest.
- [ ] Text post and poll post submit, and the pending message appears.
- [ ] Photo: pick a JPEG, PNG, and WebP; a GIF or a file over 5 MB is refused with a clear message.
- [ ] Photo upload failure (airplane mode) shows a retry; retry does not create a second post.
- [ ] Remove photo keeps the typed text. The photo is not restored after closing and reopening the app.
- [ ] Photo loads in the feed; a broken link shows "Retry photo" and recovers.
- [ ] Reply to a post: the reply appears; "Load earlier replies" pages; the reply can be deleted by its author only.
- [ ] Reply to the Daily Question works like any other post.
- [ ] A blocked user's replies disappear for the blocker.

Chat
- [ ] Chats are locked until an accepted connection exists. A stranger cannot be messaged.
- [ ] Accepted connection: open a thread, send a message, and see it on the second device in near real time (Realtime), and again after polling if Realtime is disabled.
- [ ] Send with no network shows Retry; retry sends once.
- [ ] "Load earlier messages" pages older messages.
- [ ] After a block, the thread closes and new sends fail on both devices.
- [ ] Suspended test account loses chat access.

Safety and moderation
- [ ] Report a post, a reply, and a profile; each report confirms.
- [ ] Moderator queue: filter by status and type; "Load more reports" pages; no 50-report cap warning.
- [ ] Inspect a reported reply or profile; a moderator decision creates a safety notice for the reporter with no content.
- [ ] Safety Centre and Settings show the configured safety address, or an honest "not configured" message.

Account deletion
- [ ] Delete account on a disposable account (My Space → Settings → Delete account): confirm the typed DELETE step.
- [ ] After success, sign-in fails; posts, replies, photos, and chat messages from that account are gone when checked as another user.
- [ ] A simulated storage error stops deletion and tells the user the account may be partly removed.
- [ ] Privacy and deletion pages open on the web without signing in.

Accessibility and layout
- [ ] Every new control is at least 48 dp: Replies toggle, Send reply, Load earlier, Delete, Remove photo, Retry.
- [ ] Screen reader labels read correctly for photo tiles, reply items, and chat messages.
- [ ] Reduced motion setting does not break the loading indicators.
- [ ] Layout works at small phone width and with large system text.

## 6. Verification results (this branch, local harness)

| Check | Command | Result |
| --- | --- | --- |
| Mobile check | `cd apps/mobile && npm run check` | exit 0; 55 suites, 338 tests passed; asset check ok; typecheck clean; ESLint clean |
| Database (pgTAP, local harness) | `/tmp/sqlt/reset.sh && /tmp/sqlt/run.sh` on `supabase/tests/database` | `TOTAL FAILURES: 0`. Includes `replies_media_authorization` 59/59, `private_chat_authorization` 32/32, `moderation_pagination_authorization` 26/26 |
| Edge Function (delete) | `deno check` and `deno test supabase/functions/delete-my-account/` | check clean; 14 passed, 0 failed |
| Edge Function (verify school) | `deno test --allow-net=127.0.0.1 supabase/functions/verify-school-membership/` | 3 passed, 0 failed. `--allow-net` is required because the test starts a local server |
| Production preflight | `node scripts/production-preflight.cjs` with production-shaped **placeholder** public values | passed (verifies configuration shape only, not hosted policies) |
| Production export | `npx expo export --platform web` | exported to `dist` |
| Bundle marker scan | `node scripts/scan-production-bundle.cjs` | passed (30 files, 25 JavaScript). Not a complete security scan |
| Service-key check | search of `dist` for `sb_secret_`, `service_role` | two matches, both in the Supabase client library's key-type guards (`startsWith('sb_secret_')` refuses such keys). No key value is present |
| Tracked-secrets scan | `python3 scripts/scan-tracked-secrets.py` | passed (text patterns only; binaries and history not covered) |
| Asset check | `node scripts/check-assets.mjs` | all images ok |
| Native Supabase | `supabase db reset`, `supabase test db` | **not run**: Docker is not available in this sandbox. The local PostgreSQL 16 pgTAP harness above is the substitute. Run the native commands on a machine with Docker before release |

## 7. Remaining blockers before any release

- Apply migrations to a hosted test project after explicit confirmation, then run `supabase test db` against it with Docker available.
- Verify Realtime on a hosted project, including blocking and suspension revoking live subscriptions.
- Confirm Gmail SMTP email confirmation and password reset end to end.
- Staffed moderation, monitored safety inbox, and trained moderators. Decide coverage and safeguarding procedures.
- Retention policy for backups and safety records (no period has been approved), and a reviewed privacy policy and deletion channel.
- Decide the production Android package name and signing owner.
- Decide whether pushes to `main` should keep producing demo APKs.
- Legal, child-safety, age-handling, and Google Play Data Safety review.
- A deep-link test for the chat route (`conversationId` parameter) is not yet in Jest; cover it manually in device QA.
