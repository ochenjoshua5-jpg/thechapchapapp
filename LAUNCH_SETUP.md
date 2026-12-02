# ChapChap setup and launch checklist

**Not approved for go-live yet.** These steps prepare a private test deployment; they are not a ten-minute production launch. Supabase migrations and deletion have not been tested end to end, the live web bundle contains demo fixture strings, live chat/replies/photo uploads and complete deletion are unfinished, and no external deletion-request channel or reviewed retention policy is in place. Moderation needs trained people, coverage and safeguarding procedures. The app is not approved for real student data. Complete security, legal, child-safety and Play policy review first.

## 1. Create a private test backend

1. Create a free Supabase project in the dashboard. Record its **project reference**, HTTPS project URL and public **anon/publishable** key from the project's API settings. Keep database passwords and service-role/secret keys private; do not put them in Expo or GitHub public variables.
2. On a trusted machine, from the repository root, authenticate the Supabase CLI using its normal interactive flow. Link the **test** project and apply only after reviewing migration history and backups:
   ```sh
   npx --yes supabase@3.4.0 login
   npx --yes supabase@3.4.0 link --project-ref YOUR_PROJECT_REF
   npx --yes supabase@3.4.0 db push
   npx --yes supabase@3.4.0 functions deploy
   ```
   Confirm prompts and errors. Do not push unverified migrations to production. Review dashboard Auth settings, redirect URLs, signup and email delivery; local `supabase/config.toml` defaults are not a production auth policy. The school verification function is deliberately disabled.
3. Create the intended moderator Auth user and complete its profile/onboarding so its account is active. In Supabase Dashboard → SQL Editor, use the existing **audited** administrator RPC (not a direct insert), replacing the UUID with that user's actual Auth UUID:
   ```sql
   begin;
   select pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
   select public.assign_safety_moderator('REPLACE-WITH-USER-UUID'::uuid, 'moderator');
   commit;
   ```
   This is privileged: only a trusted administrator should run it. For revocation and prerequisites see `docs/SAFETY_MODERATOR_BOOTSTRAP.md`. Verify ordinary accounts cannot open the queue.
4. Configure a real, monitored safety inbox using `EXPO_PUBLIC_SAFETY_EMAIL` in each build environment. Establish an external deletion-request channel, review static privacy/deletion pages and agree retention and backup policies before publication.

## 2. Prepare signing and GitHub Actions

1. On your own trusted machine with Java installed, generate a private Android signing keystore **once**. Choose strong passwords and retain them in a secure password manager. Do not commit the keystore. If upgrading an existing app, use its original package ID and signing key instead; a new key cannot automatically upgrade an existing install.
   ```sh
   keytool -genkeypair -v -keystore chapchap-upload.jks -alias chapchap-upload -keyalg RSA -keysize 2048 -validity 10000
   base64 < chapchap-upload.jks | tr -d '\n'
   ```
2. In GitHub repository → Settings → Secrets and variables → Actions → **Secrets**, create `ANDROID_KEYSTORE_BASE64` from that output, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (e.g. `chapchap-upload`), `ANDROID_KEY_PASSWORD`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` (the public key). All four Android secrets must be set together. Keep the keystore backed up offline; GitHub cannot recover it for you. Do not share secret values in chat.
3. Once these branch changes are reviewed and merged to `main`, open Actions → **Android APK** → Run workflow, select `main` and `supabase-live`. Wait for quality, database and build jobs; download the uploaded APK artifact and verify its signature and installation on a test device. The filename includes version, profile and commit; it is not necessarily `ChapChap.apk`. PR builds intentionally do not use signing secrets; without the four signing secrets the workflow uses a debug key and is not reliably upgradeable. The workflow and signing have not yet been verified in CI.
4. **Supabase keep-alive** uses the two Supabase GitHub secrets and can run manually or on its schedule. Schedules and free-tier behavior are not guaranteed; monitor the project independently.

## 3. Prepare a test web deployment

1. In Vercel, import the repository; use the root directory so root `vercel.json` installs and exports `apps/mobile` to `apps/mobile/dist`. In Vercel project settings add `EXPO_PUBLIC_BACKEND_MODE=supabase`, `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` using the test project's URL and **public** key, plus the monitored safety email once available. Deploy the reviewed branch as a private preview. The generated placeholder export with `example.supabase.co` cannot connect to your project.
2. Verify the app, `/privacy.html` and `/delete-account.html`, auth redirects, access rules and deletion on disposable accounts. The static pages are drafts and the external page cannot yet accept a deletion request. Hosting and free-tier limits can change.

## 4. Release gates

- Run mobile checks and a real local Supabase stack with all pgTAP tests, then validate migrations and Edge Functions in a disposable hosted project. Test deletion, storage failures, safety retention and backups end to end.
- Remove demo fixture payloads from live builds and resolve the requested zero-literal bundle scan; verify no credentials in artifacts. The literal `sb_secret_` found in validation code is not itself a credential, but violates the requested zero-string scan.
- Test Android signing, upgrade compatibility and web/device behavior. Decide and document package ownership before changing `ug.chapchap.preview`.
- Arrange staffed moderation, monitored contact and external deletion channels; finalize policies, safeguards, age handling and Google Play Data Safety disclosures with qualified reviewers. Do not release merely because this setup completed.
