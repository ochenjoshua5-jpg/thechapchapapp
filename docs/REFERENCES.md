# Day 1 GitHub reference due diligence — 15 repositories

Checked: 2026-11-29 UTC via `api.github.com` repository metadata and README endpoints. Selection: high-adoption upstream repositories relevant to Expo/React Native, social-feed/chat patterns, Supabase and testing. The list is curated for relevance and activity; stars are a changing signal, not a definitive “best” ranking. The README/metadata audit is not a full security review or a claim that every listed repository's architecture fits ChapChap.

No repository was cloned, vendored, installed, or copied into this app. No dependency was added. Use upstream docs/examples as reading references on the implementation day when the pattern is needed; inspect the exact file and version then. Re-check the license and Expo SDK compatibility before any future dependency decision. A public GitHub repo does not automatically grant permission to copy code.

## Selected 15

| # | Repository | Stars snapshot | License metadata | Why it is useful / what to inspect later | Guardrail |
|---:|---|---:|---|---|---|
| 1 | [react/react-native](https://github.com/react/react-native) | 127,025 | MIT | Core native component, accessibility, Android behavior and rendering model. | Learn platform conventions; do not add unneeded dependencies. |
| 2 | [supabase/supabase](https://github.com/supabase/supabase) | 115,602 | Apache-2.0 | Supabase platform/docs/examples and the Postgres-first model. | Hosted platform is not the zero-cost default; use local stack or demo mode. |
| 3 | [expo/expo](https://github.com/expo/expo) | 53,862 | MIT | Expo SDK, Router integration, device APIs and local development conventions. | Use versions compatible with the chosen SDK; avoid paid cloud build dependency. |
| 4 | [TanStack/query](https://github.com/TanStack/query) | 50,708 | MIT | Server-state keys, paginated loading, caching, retry and invalidation patterns. | Add only if it materially simplifies the selected stack; do not duplicate state. |
| 5 | [react-navigation/react-navigation](https://github.com/react-navigation/react-navigation) | 24,531 | No SPDX identifier returned by GitHub API | Navigation state, deep linking and accessible route patterns; Expo Router uses React Navigation concepts. | Verify the repository's actual license before any code reuse; reference-only until verified. |
| 6 | [bluesky-social/social-app](https://github.com/bluesky-social/social-app) | 18,421 | MIT | Social-feed component decomposition, paged feed and moderation-oriented UX patterns. | Study technical patterns only; do not import product policies, teen-facing mechanics or real-user content. |
| 7 | [software-mansion/react-native-reanimated](https://github.com/software-mansion/react-native-reanimated) | 11,106 | MIT | Gesture-driven and UI-thread animation patterns. | Respect reduced motion; test SDK compatibility; motion must not gate actions. |
| 8 | [Shopify/flash-list](https://github.com/Shopify/flash-list) | 7,253 | MIT | Large-list virtualization/performance patterns for feed and discovery. | Do not add before profiling; check current Expo/RN compatibility and licensing. |
| 9 | [software-mansion/react-native-gesture-handler](https://github.com/software-mansion/react-native-gesture-handler) | 6,808 | MIT | Native touch/gesture handling and accessible gesture fallbacks. | Gestures never perform romantic actions for minors; provide tap/button alternatives. |
| 10 | [supabase/supabase-js](https://github.com/supabase/supabase-js) | 4,619 | MIT | Typed Auth/database/storage/realtime client interaction patterns. | Client must never contain service-role secrets; RLS is mandatory. |
| 11 | [expo/examples](https://github.com/expo/examples) | 3,762 | MIT | Official Expo examples and SDK-compatible project wiring. | Treat examples as version-specific, not production-ready app architecture. |
| 12 | [callstack/react-native-testing-library](https://github.com/callstack/react-native-testing-library) | 3,430 | MIT | User-behavior tests that assert states and accessibility rather than implementation details. | Pair component tests with server/RLS negative tests; UI tests cannot prove authorization. |
| 13 | [mattermost/mattermost-mobile](https://github.com/mattermost/mattermost-mobile) | 2,751 | Apache-2.0 | Mature chat list, offline and low-end-device patterns. | Read only for synthetic/local demo UX; do not adopt Mattermost servers/services. |
| 14 | [supabase/cli](https://github.com/supabase/cli) | 2,475 | MIT | Local Supabase lifecycle, migrations, type generation and test workflows. | Local runtime requires a compatible free container runtime; no paid Docker/cloud setup. |
| 15 | [RocketChat/Rocket.Chat.ReactNative](https://github.com/RocketChat/Rocket.Chat.ReactNative) | 2,425 | MIT | Chat list/thread, keyboard, message state and interaction patterns. | Reference only; real teen chat remains disabled unless safety review approves it. |

## Pattern-to-day map

- Day 1–3: Expo setup examples, React Native boundaries, local Supabase CLI and API. Read [Expo](https://github.com/expo/expo), [Expo examples](https://github.com/expo/examples), [Supabase](https://github.com/supabase/supabase), [Supabase JS](https://github.com/supabase/supabase-js), and [Supabase CLI](https://github.com/supabase/cli).
- Day 2–6: route/screen composition, app lifecycle and accessible interaction. Read [React Native](https://github.com/react/react-native) and [React Navigation](https://github.com/react-navigation/react-navigation) as needed; keep the actual ChapChap design tokens/screens authoritative.
- Day 7–10: Discover/feed pagination, caching and list performance. Read [Bluesky Social](https://github.com/bluesky-social/social-app), [TanStack Query](https://github.com/TanStack/query), and [FlashList](https://github.com/Shopify/flash-list) only where the existing data shape and SDK support it.
- Day 8 and Day 10: meaningful transitions and sheets. Read [Reanimated](https://github.com/software-mansion/react-native-reanimated) and [Gesture Handler](https://github.com/software-mansion/react-native-gesture-handler); use reduced-motion alternatives.
- Day 12–13: safety and gated synthetic chat. Read the moderation/feed patterns in [Bluesky Social](https://github.com/bluesky-social/social-app) and the chat UX in [Mattermost Mobile](https://github.com/mattermost/mattermost-mobile) / [Rocket.Chat React Native](https://github.com/RocketChat/Rocket.Chat.ReactNative). Do not adopt a hosted messaging product or make chat live for teens.
- Every UI day: use [React Native Testing Library](https://github.com/callstack/react-native-testing-library) for behavior-based component tests where compatible; keep RLS/authorization tests server-side.
- Day 6: use Supabase's [RLS guide](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/database/postgres/row-level-security.mdx) and [Managing user data guide](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/auth/managing-user-data.mdx) for grants, owner-scoped server boundaries, and trusted Auth deletion. Keep app tests aligned with the current [React Native Testing Library v14 guide](https://github.com/callstack/react-native-testing-library/blob/main/skills/react-native-testing/SKILL.md).

## Excluded from the zero-cost implementation path

The separate Drive “Reference Library (30 Repos)” includes references associated with hosted/commercial services and build products (for example GetStream, Sentry and EAS workflows), as well as other larger starter kits. They may be useful for reading, but this 70-hour plan does not add a paid SDK, paid hosted service, paid cloud build, or dependency on a free quota. The following specifically remain excluded: paid messaging SDKs, paid SMS, paid analytics/crash-reporting plans, paid media/moderation, paid domains, and paid app-store enrollment.

## Limitations / next validation

- The GitHub API star count and push date are a single 2026-11-29 snapshot; they will change.
- The API returned no SPDX license for React Navigation. Verify its current LICENSE before any code reuse or package decision.
- License metadata is not a security audit. Check the repository's current LICENSE, package transitive licenses, supported React Native/Expo versions, issue/release activity and local build behavior before adopting any package.
- Day 1 reviewed public metadata and README entry points, not the full codebase. Later day prompts should request only the specific file/example needed and record it in this file if it informs a decision.
- No dependency versions are locked until the real PRD is available and an Expo template is selected.

## Day 6 source inspection note — 2026-11-29 UTC

Opened the exact upstream files linked above (not just repository metadata). The Supabase RLS guide emphasizes that table grants and RLS policies are separate checks, recommends explicit grants and owner policies, and shows `auth.uid()`-scoped authorization. Supabase's Auth user-management guide recommends deleting Auth users through the Admin API and notes that user-owned Storage objects can prevent deletion; this informed a trusted Edge Function rather than a service-role key or caller-selected user ID in the mobile app. The React Native Testing Library v14 skill recommends accessible roles/names and testing user-visible behavior, while explicitly leaving authorization to server-side tests. These are reference patterns only; no upstream code was copied and no package was added. See `docs/DAY6_PROFILE_SETTINGS.md` for implementation scope and validation limits.
