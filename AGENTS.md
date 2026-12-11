This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Project context — read first

Mine Forge Fight is a Deep Corp–style mining + stronghold game. **Before changing anything, read
[`docs/GAME_STATE.md`](docs/GAME_STATE.md)**: it explains the gameplay rules, the code map, the
simulation ↔ renderer design, how to run and test, known gotchas, and what's left to build.
Keep that file up to date when you change gameplay or architecture.

Essentials:
- Node is installed via nvm only: run `source ~/.nvm/nvm.sh` in non-interactive shells.
- Game logic lives in `src/game/` (pure TS, no React Native/Skia); rendering in `src/components/`.
- The user's rule: tunnels/shafts never run side by side (one rock tile between them). Don't break it.
- Every APK has a version code of its own (the android-apk run number) and says which build it is on the
  menu's last line ("build 67 · 4dc1c5f · 2026-12-11 15:20 UTC"; `app.config.js` over `app.json`,
  `src/components/buildLabel.ts`). When the user says an update didn't show up, ask for that line.
- The game autosaves (Zustand `persist` → `localStorage`, see `src/game/save.ts`); give new state a default.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## After every push: test, then the APK into the chat

Pushes to `main` and `release-prep` run the typecheck, lint and tests on GitHub, and build the Android APK only
if they all pass (`.github/workflows/checks.yml`). After pushing, watch the result with
`scripts/ci-watch.sh <commit> <branch>` (line by line, e.g. with a monitor; `OUT_DIR=` sets where the APK lands):

- `APK READY <link> · file <path>` → **after every build, post the APK's download link in the chat** (the fixed
  release link it prints, with the commit and a line on what's in the build), and send the file too as a
  downloadable attachment.
- `CHECKS FAILED` / `APK FAILED` → tell the user in the chat what broke (the `ERROR` lines), fix it, push again
  and watch the new push.
- `CANCELLED` → a newer push took over; watch that one instead.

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

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
