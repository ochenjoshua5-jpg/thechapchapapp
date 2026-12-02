# thechapchapapp

ChapChap, a school community app prototype for Naalya Schools. It uses synthetic demo data by default; it is not a production-ready student app.

- [14-day, zero-cost build playbook (plain text)](docs/archive/CHAPCHAP_14_DAY_ZERO_COST_BUILD_PLAYBOOK.txt)
- [Prompt-improver agent prompt (plain text)](docs/archive/CHAPCHAP_PROMPT_UPGRADER_AGENT_PROMPT.txt)
- [One-week, 35-hour build playbook (plain text)](docs/archive/CHAPCHAP_ONE_WEEK_BUILD_PLAYBOOK.txt)
- [One-week, 35-hour build playbook (Markdown)](docs/archive/CHAPCHAP_ONE_WEEK_BUILD_PLAYBOOK.md)

Historical root playbooks are preserved in [docs/archive](docs/archive/).

## Day 14 stabilization handoff

The mobile app's clean install, typecheck/lint/unit tests, and demo-mode web export passed. The local web preview runs without a paid service or cloud login. The local Supabase database could not start because Docker/Podman is absent, so migration execution and all RLS/SQL authorization tests remain **unverified**. No Android APK was produced because the JDK and Android SDK are absent.

- [Exact Day 14 results, security checks, current feature gates, and launch blockers](docs/DAY14_STABILIZATION.md)
- [Mobile setup, demo, and optional local Supabase instructions](apps/mobile/README.md)
- [How to replace the app's images yourself, and the specs each file needs](docs/ASSET_REPLACEMENT_GUIDE.md)
- [Shot list: which images to get and what each one shows](docs/ASSET_SHOT_LIST.md)

For the synthetic web demo, run from `apps/mobile/`:

```sh
cp .env.example .env
npm ci
EXPO_PUBLIC_BACKEND_MODE=demo npm run web -- --host lan
```

This is a development preview, not a production build, signed APK, store approval, or proof of backend/RLS safety.
