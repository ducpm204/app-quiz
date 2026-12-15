# Ghim HSK: research and implementation

Research date: 2026-10-19. Target: https://quiz.com/, not Quizizz/Wayground.

Follow-up observation: 2026-10-20.

## Observed

- Public homepage offers a searchable/category-based quiz library, quiz editor, AI generator and PIN-based multiplayer entry. Source: https://quiz.com/ and a browser accessibility snapshot.
- Public detail pages show title, creator, question count, duration, language, Play and question previews. Source: https://quiz.com/20a91f2f-cc40-425c-ae14-3b3fa1dee8c8/ . REA controlled browser capture (DOM + accessibility): `ev_737094602c2eeff41b98a6ee41ca6a38ec729e04aea9a026c42c92d8a85c88a2`.
- Opening Quiz editor from the public homepage displays authentication choices. Observed through browser UI; the authenticated editor itself was not inspected.
- Opening the public Play route exposes a host lobby: PIN, waiting-player state, Join on this device, Start game, slide preview, audio settings and team/leaderboard/safety controls. Source: https://quiz.com/play/20a91f2f-cc40-425c-ae14-3b3fa1dee8c8/ ; directly observed in the browser on 2026-10-20. This verifies the lobby UI, not the effects of each setting or multiplayer execution.
- REA homepage URL-only capture: `ev_c5496f2f3508a68dc62f8e3b2d5a0bea2100cb77d6a2e6caf2cc20b2bb240d1e`. This record establishes navigation only, not UI behavior.

No claim is made about their private backend, database, scoring algorithm, authenticated editor internals or source code. No third-party question bank or artwork was copied.

## Source-code references inspected

Public source was read separately from product observation. The first implementation pass preceded this source review; the following review informed the result filters and duplicate-option checks rather than retroactively describing that first pass as source-based.

| Source (pinned commit)                                                                                                                                                                                                                                    | Actual code read                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | What fits this base                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [wingkwong/react-quiz-component](https://github.com/wingkwong/react-quiz-component/tree/9902e94ab00614846458b8ca9a4ba4721a3e6398), [MIT license](https://github.com/wingkwong/react-quiz-component/blob/9902e94ab00614846458b8ca9a4ba4721a3e6398/LICENSE) | [engine.ts: createSession, getQuizState, quizReducer](https://github.com/wingkwong/react-quiz-component/blob/9902e94ab00614846458b8ca9a4ba4721a3e6398/src/lib/engine/engine.ts#L50), [prepare.ts: validateOptions/prepareQuestions](https://github.com/wingkwong/react-quiz-component/blob/9902e94ab00614846458b8ca9a4ba4721a3e6398/src/lib/engine/prepare.ts#L4), [QuizResultFilter](https://github.com/wingkwong/react-quiz-component/blob/9902e94ab00614846458b8ca9a4ba4721a3e6398/src/lib/core-components/quiz-result-filter.tsx#L4) | Separate current question, answer state, completion and result review. Gate submit on completion. Review filters distinguish all/correct/incorrect/unanswered and preserve original question numbering.                        |
| [hugobarragon/react-quizzes](https://github.com/hugobarragon/react-quizzes/tree/085a3963e3bdc7f70842ab53a690fa01a0adca4f), [MIT license](https://github.com/hugobarragon/react-quizzes/blob/085a3963e3bdc7f70842ab53a690fa01a0adca4f/LICENSE)             | `src/QuizzBuilder/reducer/reducer.ts`: ADD/DELETE/PATCH/MOVE operations by item ID; FormBuilder; AddInputOption.onSaveOption; Quiz.handleSubmit validation                                                                                                                                                                                                                                                                                                                                                                               | Preserve question identity while editing, validate draft before publishing, and reject ambiguous duplicate choices. Current editor retains stable question keys and remaps the correct answer index when an option is removed. |
| [harishdurga/laravel-quiz](https://github.com/harishdurga/laravel-quiz/tree/9bf62f705576400e6e36cf0decbe4b0c1b16a1ff), [MIT license](https://github.com/harishdurga/laravel-quiz/blob/9bf62f705576400e6e36cf0decbe4b0c1b16a1ff/LICENSE.md)                | [QuizAttempt.php](https://github.com/harishdurga/laravel-quiz/blob/9bf62f705576400e6e36cf0decbe4b0c1b16a1ff/src/Models/QuizAttempt.php): calculate_score, get_score_for_type_1_question, validateQuizQuestion, validate; QuizParticipant.quiz_attempts; QuizAttemptTest                                                                                                                                                                                                                                                                  | Persist attempt/answer records and compare option IDs server-side; scope questions to their quiz. Keep our JWT ownership checks and completed-only review, which are not established by those model methods alone.             |

These are references, not installed dependencies or copied implementations. The React component's headless engine still expects answer keys on the client; that conflicts with this app's server grading. Its DOM components and the older editor's Ant Design dependencies also do not fit Expo NativeWind. Existing HTTP/auth/schema remain the integration foundation.

Rejected candidate: `nirav-gajera/quizmaster` had no detected license file or GitHub license metadata at inspection time. Its source was only reviewed conceptually, not copied. Its controller also illustrates pitfalls to avoid: grading questions beyond an attempt's selected subset, relying on client timeout flags and checking completion outside a transaction lock.

## Reference-to-local mapping

- Result review/filter concept → `src/features/quiz/review.ts`, `TakeScreen.tsx`, `tests/quiz-review.test.mjs`.
- Draft validation/option identity → `editor.ts`, `CreateQuizScreen.tsx`, `tests/quiz-editor.test.mjs`; backend CreateQuizRequest enforces the same constraints.
- Attempt answer records/server grading → existing DbQuizInfrastructure plus TakeDetailResource; ApiQuizTest verifies ownership, repeat submission and answer-key visibility.

No claim is made that any reference code is production-safe as a whole. Only the named source boundaries were inspected.

## Design choices for this base

The user selected individual practice and quiz creation. Reuse the existing Expo Router, NativeWind, SecureStore/JWT service and Laravel quiz schema. Use HSK1–6 as library filters. Any signed-in user can create a published quiz with 1–30 single-choice questions, 2–4 options and one correct answer. Existing quiz tables and server-side scoring are reused without a migration.

TanStack Query owns quiz/attempt server data. Selection/navigation/form state stays local. Query caches are isolated by authenticated account. The existing HTTP core owns fetch/JSON/errors; quiz requests share JWT rotation with profile requests. POST creation/start are not automatically retried.

Flow: library/search/filter or My quizzes → detail → start → save each answer → finish → score and answer review. History supports continuing saved attempts and reopening results. The server checks ownership and hides correct answers until completion. Finish is idempotent so a lost network response can be retried safely.

Creation: details → questions/options/correct choice → review/publish. Errors retain form values. Leaving an unsaved editor requires confirmation. Published quizzes are visible to signed-in users.

Not included in this iteration: real-time PIN rooms, AI/PDF generation, uploads, ratings, timers/speed bonuses, drafts or post-publication editing. These require additional backend behavior rather than decorative controls.

## API contract

All endpoints use JWT under `/api/v1`:

- `GET /quizzes?q=&level=&mine=1&page=1`: paginated library.
- `POST /quizzes`: create/publish with title, optional summary/level and questions.
- `GET /quizzes/{id}`: playable detail without answer keys.
- `POST /quizzes/{id}/takes`: create attempt (existing base endpoint).
- `POST /takes/{id}/answers`: persist one selected answer (existing base endpoint).
- `PUT /takes/{id}/finish`: grade/finish, safe to repeat.
- `GET /takes/{id}`: own attempt, selections and completed review.
- `GET /takes?page=1`: own history.

Limits: title75 characters, summary75 characters and255 UTF-8 bytes, question2000 characters, answer500 characters. Correct-answer indices are zero-based. Scores and result ownership are authoritative on the server.

## Evidence boundary

Public browsing answered library/detail/auth-gate/host-lobby questions. Authenticated reference editor and live multiplayer gameplay remain unobserved. Ghim HSK's editor/player are implementation decisions fitted to the existing base, not reconstructions of private Quiz.com code.

## Local validation

- Frontend: 34 Node tests pass; TypeScript, strict ESLint and Prettier checks pass. Coverage applies to imported pure logic and API modules, not every screen.
- Backend quiz/schema: 13 tests, 135 assertions pass. An unrelated legacy registration-throttle expectation still fails in the combined auth suite because throttling was removed earlier.
- Android/iOS Hermes and static web bundles export successfully.
- Browser flow on a separate SQLite database: register/login, unsaved-editor confirmation, duplicate-choice rejection, create/publish two-question quiz, start, save answer, reload/restore selection, finish with 1/2 score, incorrect-only review filter, history, search and HSK empty state. No horizontal overflow at 390px light and 320px dark; no browser errors during the checked flow.
- Physical-device behavior and signed APK/IPA builds have not been checked. Production data was not used for the browser test.
