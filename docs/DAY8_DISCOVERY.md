# Day 8 — campus-first Discover

Status: implementation complete in this branch; final checks are recorded below. Date: 2026-11-29 UTC.

## Visual references reviewed

All seven Google Drive images were opened and inspected before implementation.

- `compass hub.png` is the useful product reference: a calm light canvas, lilac/mint/coral accents, campus hub context, and compact pastel interest-group tiles. Discover adopts the group-card hierarchy, filter rails, and campus-first tone—not its member/online counts or roster claims.
- `homee.png` includes a campus-moment gallery, but it is embedded in an individual teen profile. Only the gallery idea informed a separate, horizontal **illustration-only** campus-moment strip. No profile, age, music/profile details, real student photos, or social proof was copied.
- `discover.png`, `dicover app.png`, `discover them.png`, `brina .png`, and `screen.png` center named teen profiles and Pass/Profile/heart/Super/Nkusiimye or swipe-like mechanics. Those person-card and romantic actions were deliberately excluded. Broken image slots visible in two references also informed the explicit local image fallback requirement.
- The original `ChapChap PRD v3` was not found in Drive. The references above are visual guidance, not a substitute for that PRD; no claim is made that the original PRD was reviewed.

The reference files were temporary inspection material and are not included in the app/repository.

## Ten relevant upstream repositories reviewed

This is a curated, highly adopted, relevant set—not a globally ranked “top ten.” Metadata/README snapshots are in `docs/REFERENCES.md`; the source files below were also inspected on 2026-11-29. No upstream code was copied and no dependency was added.

| Repository | Source reviewed | Guidance applied to Day 8 |
|---|---|---|
| [React Native](https://github.com/react/react-native) | [`Pressable.js`](https://github.com/facebook/react-native/blob/main/packages/react-native/Libraries/Components/Pressable/Pressable.js) | Use native press semantics, visible selected/disabled state, and touch-sized campus/report controls rather than gesture-based discovery. |
| [Expo](https://github.com/expo/expo) | [`expo-image` Image.tsx](https://github.com/expo/expo/blob/main/packages/expo-image/src/Image.tsx) | Image loading can fail even when a component supports caching; keep this screen offline-first with bundled artwork and a local fallback. `expo-image` was not added. |
| [Bluesky Social App](https://github.com/bluesky-social/social-app) | [`FeedCard.tsx`](https://github.com/bluesky-social/social-app/blob/main/src/components/FeedCard.tsx) | Decompose feed/card visuals into clear presentational pieces; do not borrow follow, profile, or person-discovery mechanics. |
| [Shopify FlashList](https://github.com/Shopify/flash-list) | [`FlashList.ts`](https://github.com/Shopify/flash-list/blob/main/src/FlashList.ts) | Keep the current screen on the existing scroll view; revisit virtualization if catalogue growth or profiling warrants it, rather than adding a dependency pre-emptively. |
| [TanStack Query](https://github.com/TanStack/query) | [`infiniteQueryBehavior.ts`](https://github.com/TanStack/query/blob/main/packages/query-core/src/infiniteQueryBehavior.ts) | Treat each cursor as a page parameter, keep filters bound to the query, and ignore stale work; retain the repository’s existing cursor contract instead of adding a cache library. |
| [React Native Reanimated](https://github.com/software-mansion/react-native-reanimated) | [`useReducedMotion` docs](https://github.com/software-mansion/react-native-reanimated/blob/main/docs/docs-reanimated/docs/device/useReducedMotion.mdx) | Query the OS motion preference. The implementation uses built-in `AccessibilityInfo` and listens for changes rather than adding Reanimated. |
| [React Native Testing Library](https://github.com/callstack/react-native-testing-library) | [`role.ts`](https://github.com/callstack/react-native-testing-library/blob/main/src/queries/role.ts) | Test accessible roles, names, selected states, and user-visible outcomes—not implementation-only animation state. |
| [Discourse](https://github.com/discourse/discourse) | [`topic-list/item.gjs`](https://github.com/discourse/discourse/blob/main/frontend/discourse/app/components/topic-list/item.gjs) | Keep group-card content and actions in an explicit hierarchy; avoid treating a card with a report action as one inaccessible monolithic control. |
| [Mastodon](https://github.com/mastodon/mastodon) | [`status.rb`](https://github.com/mastodon/mastodon/blob/main/app/models/status.rb) | Visibility/exclusion belongs at the server boundary. Existing Day 7 approved-content, account, and block filtering remains unchanged. |
| [Supabase](https://github.com/supabase/supabase) | [Postgres RLS guide](https://github.com/supabase/supabase/blob/master/apps/docs/content/guides/database/postgres/row-level-security.mdx) | RLS and grants are separate controls; preserve the Day 7 server-filtered, least-privilege DTO path instead of adding client table reads. |

## Implemented

- Replaced the text-only introduction with a campus-community hero, original offline-bundled school artwork, and an interest/campus visual system aligned with `compass hub.png`.
- Added horizontal campus and interest filters with accessible names, selected/checked states, keyboard focus treatment, and 48-point campus controls. Group cards use responsive one-column layout on narrow screens and a pastel two-column composition on wider screens.
- Kept the Day 7 `CommunityDiscoveryItem` allow-list and server repository unchanged. Group tiles contain only their existing approved title, summary, campus slug, and interest slugs—no author/profile data, member counts, rankings, or romantic signals.
- Added a three-card campus-moment strip using original, bundled illustrations of study, sport, and gardening ideas. The UI explicitly says these are **not live posts or event listings**; it invents no times, participants, or real student content.
- Added `SafeArtworkImage`: local assets do not depend on the network, and decode errors replace the slot with an accessible branded illustration. The 4 JPEGs together are about 350 KB.
- Replaced the activity spinner with a static, screen-reader-labelled loading skeleton. Added distinct empty/no-filter-results states, connection error/retry states, inline pagination retry that keeps the loaded page, and a visible end-of-list message only after a successful final page.
- Preserved opaque keyset cursors. Stale requests are ignored, repeated IDs (including duplicates within one response) are suppressed, repeated pagination requests are guarded, and a cursor that does not advance is stopped instead of looping. Failed next-page requests retain the current items and retry the same cursor.
- Campus selection remains optimistic, but preference writes are serialized. A failed current write restores the last confirmed selection with a visible error; an older failed write cannot roll back a newer tap.
- Added a report affordance to each group card and an accessible safety-information modal. It states plainly that sample listings cannot submit reports and that **nothing was sent**. Real report submission remains blocked until a server reporting endpoint exists.
- Added a 160 ms built-in `Animated` fade for newly filtered results; it is stopped when superseded and uses the native driver outside web. `AccessibilityInfo` follows Reduce Motion changes, animations default to off until the system preference is known, and the report modal disables its transition when reduction is requested. Selection and loading results are visible without animation, so animation is never the only success signal.
- Updated `AppShell` to display the injected screen repository’s mode, which keeps error/demo screen states truthful under tests and previews.

## Validation

- `npm run check` in `apps/mobile`: **pass** — TypeScript, ESLint, and 25 Jest suites / 139 tests.
- Targeted Discover coverage includes campus/interest filtering, failed and out-of-order preference-save rollback, static loading skeleton, connection retry, failed-page retention and same-cursor retry, duplicate suppression, non-advancing-cursor recovery, no-results reset, image fallbacks, reduced-motion behavior, 320 px single-column and standard-width two-column layouts, accessible report affordance, and unavailable-catalogue retry.
- `git diff --check`: **pass**.
- `npm ci` completed without changing dependency manifests. npm reported 11 moderate audit findings and the existing Jest 29 / `jest-watch-typeahead` Jest 30 peer-version warning; these were not auto-fixed or suppressed.
- `npx expo export --platform web`: **pass**; Metro bundled the four local illustration assets and all web routes.
- Expo web preview is running on port 8081 for interactive review. The sandbox has no browser binary, so no rendered screenshot comparison was available from the agent side; the inspected reference hierarchy was applied and the live preview is available for visual review.

## Guardrails and limitations

No romantic action, person-card swipe, profile card, or new endpoint was added. Any future person-card prototype still requires synthetic fixtures and a server flag that is false for real users. Device connectivity is not directly sampled (no network package was introduced); retryable backend failures are described as connection issues with a retry path rather than falsely asserting the radio is offline. A production reporting flow and review against the unavailable original PRD remain separate follow-ups.
