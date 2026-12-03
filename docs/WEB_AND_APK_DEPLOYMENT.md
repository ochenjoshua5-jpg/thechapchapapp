# Web and APK deployment notes

## Netlify (web app)

The repository root `netlify.toml` builds the static web app and publishes `apps/mobile/dist`:

1. In Netlify, choose **Add new site > Import an existing project** and select this repository. Keep the base directory empty; the root `netlify.toml` supplies the build command and publish folder.
2. Deploy. The build runs `npm ci` and `npx expo export --platform web` in `apps/mobile` on Node 22.
3. The default build is **synthetic demo mode** (`EXPO_PUBLIC_BACKEND_MODE=demo`, with the preview-demo flags set in `netlify.toml`). Demo data is fictional and no real accounts are used.
4. For the Supabase backend, set `EXPO_PUBLIC_BACKEND_MODE=supabase`, `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in Netlify's environment settings (public values only), and remove the three demo overrides from `netlify.toml` for that deployment. Never add a service-role or secret key.

The web export uses Expo's `single` output (one `index.html` shell with the app bundles injected; routes render in the browser). Expo's `static` output produced HTML with no app script, so the site stayed on "Restoring your saved session…". `netlify.toml` rewrites unknown paths to `/index.html` so deep links such as `/discover` open in the browser, while `/privacy.html` and `/delete-account.html` are still served as files. The app is installable as a home-screen web app through `apps/mobile/public/manifest.json`. Local check: `cd apps/mobile && npx expo export --platform web` and serve `apps/mobile/dist`; a plain static server won't apply the Netlify rewrite.

Netlify has not been connected or deployed from this environment. Connecting the site requires your Netlify account.

Vercel may use the root `vercel.json` to install and export `apps/mobile` to `apps/mobile/dist`. Configure `EXPO_PUBLIC_BACKEND_MODE`, public Supabase URL and anon/publishable key in the hosting project for a hosted build. Never use a service-role or secret key in public variables. Static pages at `/privacy.html` and `/delete-account.html` are drafts, not proof of store compliance: a monitored external deletion-request channel, accurate retention policy and legal review are still required.

For manual Android CI choose `supabase-live` or `demo-preview`. Live builds require `SUPABASE_URL` and `SUPABASE_ANON_KEY` as repository variables or secrets. Push and PR builds default to demo preview. Optionally provide all four secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`; without them the generated debug key is not suitable for upgradeable distribution. Preserve the package ID and original release signing key when upgrading an existing installation. Protect the keystore and passwords; losing them can prevent upgrades. No APK has been signed or device-tested here.

The keep-alive workflow runs on calendar days using `*/5` and can be run manually. GitHub scheduled jobs can be delayed or disabled, Supabase policies can change, and a REST request may not prevent pausing: this is best-effort, not a guarantee. It needs `SUPABASE_URL` and `SUPABASE_ANON_KEY` repository secrets and never a service-role key.
