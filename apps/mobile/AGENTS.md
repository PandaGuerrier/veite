This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Architecture — features

All feature code lives in `src/features/<feature>/`; `src/app/` only holds routing.

```
src/
  app/                     # Expo Router only: _layout.tsx navigators/guards + one-line route files
  features/<feature>/
    screens/               # <name>-screen.tsx — the actual screen, default export
    components/            # components used only by this feature
    api/                   # <feature>-api.ts — endpoint calls + response types, built on `request` from @/lib/api
    providers/, hooks/, storage/
  components/              # shared UI only: themed-*, ui/* primitives, app-tabs
  lib/                     # shared infra: HTTP client (api.ts), types
  hooks/, constants/       # shared
```

- A route file is a re-export, nothing else: `export { default } from '@/features/auth/screens/login-screen';`
- Layouts (`_layout.tsx`) stay in `src/app/` — navigator config and `Stack.Protected` guards are routing.
- New feature → new `src/features/<feature>/` folder. Code used by two features moves to `components/`, `lib/` or `hooks/`.
- Existing features: `auth` (magic link, Apple, Google, onboarding guard), `movies` (swipe deck, search, library, title page), `friends` (friends, shares), `account` (profile, avatar, email change), `taste` (onboarding: eras, kinds of cinema, platforms, evaluation).

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Screen code lives in `src/features/` (see above).
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
