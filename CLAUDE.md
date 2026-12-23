# Leer Nederlands

A phone-first web app (PWA) that helps one learner pass the Dutch **Inburgering A2** exam, with spaced repetition of useful phrases.
Live at https://ivanmazala.github.io/language-learn/ and deployed by GitHub Actions on every push to `main`.

## Commands
- `npm test`: Vitest unit tests
- `npm run build`: type-check and production build
- `npx vite preview --port 4173`: serve the build for browser checks (Playwright is preinstalled)

## Rules that protect the learner's data
- Phrase IDs in `src/data/seed.ts` are permanent: add phrases only at the end of a topic, never renumber or delete.
- Any change to stored progress (`src/lib/store.ts`) needs a migration and a test.
- Every phrase needs 3 successful recalls before FSRS takes over (`src/lib/scheduler.ts`). Don't weaken this.
- No API keys or secrets in client code.

## Product constraints
- The learner uses only an Android phone (Chrome), with no computer. Everything must work and be testable there.
- About 10–15 minutes of study a day. Exam priorities: Speaking, then Writing.

## Virtual team
This project uses the shared **virtual-dev-team** plugin (repo `ivanmazala/virtual-dev-team`, enabled in `.claude/settings.json`). Run a whole feature with `/feature <idea or backlog ID>`.

| Role | Agent | Owns |
|---|---|---|
| Project manager | `project-manager` | `docs/backlog.md` |
| Business analyst | `business-analyst` | `docs/product/`, `docs/specs/`, and checks the Dutch content |
| Architect | `architect` | `docs/architecture/`, the technical design section of each spec |
| Developer | `developer` | `src/`, unit tests |
| QA tester | `qa-tester` | `docs/qa/`, extra automated tests |

Critical areas for QA regression checks: saved progress survives a reload and an app update, the 3-recall ladder holds, and the app works at phone width in Chrome on Android.

Definition of done: the acceptance criteria pass in QA, `npm test` and `npm run build` pass, saved progress is unaffected, and the backlog is updated.
