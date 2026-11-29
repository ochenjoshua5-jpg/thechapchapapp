# ChapChap mobile — Day 2 foundation

Android-first Expo + React Native + TypeScript scaffold. This is a UI foundation, not a production-ready app.

## Included

- Expo Router is the single navigation owner. There is one `app/` route tree, with five persistent tab routes: **Home**, **Discover**, **Mukwanos**, **Chats**, and **My Space**.
- All tabs use the same safe-area shell and accessible header, with a neutral “Coming soon” state. `backBehavior="initialRoute"` takes Android back from another tab to Home; the normal root behavior applies from Home.
- Reusable controls and feedback primitives: `ChapHeader`, `Button`, `TextField`, `CampusPill`, `InterestChip`, `Toast`, `Skeleton`, `EmptyState`, and `OfflineBanner`.
- Interactive controls expose accessible names and state, preserve system text scaling, and use 48dp minimum targets where they are actionable. The tab bar uses a 64dp reference height plus system safe-area inset.

## Run and validate

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run start -- --web
```

For an Android phone with Expo Go, run `npm start` and scan the local QR code. This repo contains no Android SDK/JDK or emulator, so the web Metro smoke test and component tests are not a substitute for a device/back-button/accessibility pass.

## Design decisions

`src/theme/tokens.ts` separates values that can be read in the supplied PNGs from the few provisional surface/text/layout values. Confirmed references include primary purple `#7957FF`, inactive navigation `#9494A3`, input fill `#EAE5FF`, disabled fill `#F5F5FA`, error coral `#FF7185`, divider `#F2F1F7`, and 64/48/24/12dp navigation/touch/icon/safe-area measurements. Unspecified colors, spacing, and type values are explicitly provisional; system fonts are used. Campus pills are neutral instead of inventing campus colors. Navigation icon silhouettes match the reviewed reference; no badges, counts, or verification indicators are enabled.

The Expo-generated app/splash icons remain temporary scaffolding, not approved ChapChap brand assets. The downloaded reference PNGs are not bundled. No student photos or production data are present.

## Demo/privacy boundary

The app starts with **no cloud credentials, `.env`, paid service, or network dependency**. There is no auth, Supabase, feed, profile data, live chat, network listener, analytics, or global toast queue. Chat is a placeholder. `OfflineBanner` and `Toast` only render caller-provided presentation; the app does not infer connectivity or send notices. Product-specific behavior remains deferred because PRD v3 is still unlocated.

For a free fallback, use local Expo Go on an Android device or the web preview plus automated tests. If a device/SDK issue consumes 45 focused minutes, continue with the web preview/tests and record the device check as pending; do not depend on paid EAS builds or hosted services.

## Dependency and security notes

Expo/RN and Expo Router versions are the official tabs-template versions for SDK 58. `lucide-react-native` (ISC) plus Expo-compatible `react-native-svg` (MIT) provide the reference Lucide navigation shapes; the test and Expo ESLint packages are MIT. No custom font or animation dependency was added beyond the official template dependencies.

At final validation `npm audit` reported 11 moderate findings and no high/critical findings; `npm audit --omit=dev` reported three moderate findings in the Expo → `@expo/fingerprint` → `minimatch` chain, including a `minimatch` denial-of-service advisory. The remaining findings are in Jest/Jest-Expo test tooling. The registry's suggested Expo remediation downgrades to 52, which is incompatible with this SDK 58 app, so it was not applied. Expo's top-level `jest-expo` peer range supports Jest 29, but one watch-only transitive package requests Jest 30 and npm emits a peer-override warning; the non-watch test command passes. Recheck when upstream publishes a compatible patched set; this scaffold is not approved for production use.
