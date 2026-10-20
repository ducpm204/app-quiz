# Quiz ZH

Expo SDK 57 app based on the Chinese app's rice-paper palette, Manrope typography and Quiz ZH artwork.

Styling uses NativeWind 4 and Tailwind CSS 3, matching the source app. `tailwind.config.js` defines the semantic colors, fonts and radii; `ThemeVars` applies the light/dark color variables. Babel, Metro and `nativewind-env.d.ts` enable `className` on native and web. After changing styling configuration, restart with `npx expo start --clear`.

## Run locally

```sh
npm install
npm start
```

Use Node.js 24 (`.nvmrc`) and npm. For the browser: `npm run web`. For Expo Go: `npx expo start --go`. `npm run android` compiles and runs the Android development client; `npm run ios` requires macOS and Xcode. Restart Metro after changing configuration with `npm run start:clear`.

API configuration comes from `EXPO_PUBLIC_API_URL`, defaulting to `http://127.0.0.1:8000/api/v1`. Start Laravel with `php artisan serve --host=0.0.0.0 --port=8000`. Copy `.env.example` to `.env`, set the API URL and restart Expo with `npm run start:clear`. On Android emulator use `http://10.0.2.2:8000/api/v1`; on a physical phone use the computer's LAN IP and keep both devices on the same network. The app does not infer a backend address from the Expo host. Production must use an HTTPS API URL.

As in the source app, `services/api/http/core.ts` owns HTTP requests, JSON headers, bearer tokens, timeout and error parsing. Auth methods call its `get`/`post` helpers; screens call the shared API service. Only the HTTP core calls `fetch`.

## Connected endpoints

| Endpoint              | Behavior                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| `POST /auth/register` | Username, email and password; success opens login.                                             |
| `POST /auth/login`    | Username and password; saves the returned JWT.                                                 |
| `GET /auth/profile`   | Loads the current user's full profile.                                                         |
| `POST /refresh`       | Rotates the current JWT, including expired JWTs within the refresh window.                     |
| `POST /auth/logout`   | Revokes the JWT and clears the local session. Offline sign-out still clears local credentials. |

The client reads both HTTP status and the backend's JSON `status_code`, including `500 / Unauthenticated.`. Rejected profile requests share one refresh and retry once. Temporary network failures keep the saved token for retry. On native, JWTs use SecureStore; web uses sessionStorage and requires signing in again after closing the tab. Passwords are never persisted.

Authenticated routes use Expo Router protected routes. Profile has loading, retry and error states. There is no edit-profile control because no update endpoint exists.

## Quiz flows

Browse/search the library, filter by HSK level or view My quizzes. Create a quiz through details, questions and review; publishing makes it available to signed-in users. Each quiz has1–30 single-choice questions and2–4 distinct answers per question. Creating/publishing requires a working backend; no demo question bank is bundled.

Starting a quiz creates an attempt. Each selected answer is saved to the server; History can reopen an incomplete attempt. Finish returns the server score and correct answers, with filters for questions to review. Finished attempts cannot be changed, and finish can be retried safely after a lost response.

Quiz APIs add `GET/POST /quizzes`, `GET /quizzes/{id}`, `POST /quizzes/{id}/takes`, `POST /takes/{id}/answers`, `PUT /takes/{id}/finish`, `GET /takes/{id}` and `GET /takes`. TanStack Query owns server data; caches reset when the signed-in account changes. All calls use the same HTTP core and JWT refresh logic as auth.

See [research and source references](docs/quiz-research.md) for observed Quiz.com behavior, pinned source-code references, choices fitted to this base and coverage limits. PIN rooms and AI generation are outside this iteration.

## Checks

Node.js 24 is used for the dependency-free tests of the TypeScript API client. Prettier sorts Tailwind classes; ESLint keeps the React Compiler checks enabled.

```sh
npm run check
npm run test:coverage
npm run build:bundles
```

Export writes web assets and Android/iOS JavaScript/Hermes bundles to `dist/`. It does not create an APK, IPA or signed store build.

Browser smoke tests use a separate SQLite backend database, never the working database. The copied Manrope font license is in `assets/fonts/OFL.txt`.

## Native builds and release configuration

The native application identifier is `com.pmd.quiz.zh`, separate from Hatsukai. App metadata, Quiz ZH icons, splash screen, bundled font/asset plugins, Vietnamese locale and Android release shrinking are configured. Camera, microphone and media-library permissions are blocked because the current app does not use them.

`eas.json` includes development-client, internal preview APK/device iOS, iOS simulator, store-dev, testflight-dev and production profiles. `npm run build:android`, `build:ios` and `build:ios-sim` use preview profiles; `build:ipa` uses production. Link this app to its own EAS project and configure signing before using cloud builds. The source app's project ID, credentials and API address are not shared.

Set `EXPO_PUBLIC_API_URL` in the matching EAS environment (development, preview or production), including `/api/v1`. `EXPO_PUBLIC_API_TIMEOUT_MS` defaults to 15000 and accepts integers from 1 through 120000. Public Expo variables are embedded in the app; never put secrets in them. Production builds reject missing, local or non-HTTPS API URLs. `npm run check:release-env` checks local release variables, while `npm run release:dry` runs checks and exports bundles without publishing. The bundle check verifies auth markers and rejects known demo credentials.

Source-app recording, HMAC signing, mock API, multilingual screens and custom native workarounds are not enabled: the current backend and screens do not use them. No native Android/iOS directories are committed; Expo plugins generate their configuration during prebuild.
