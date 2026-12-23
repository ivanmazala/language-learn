# Architecture overview

Owner: architect.

```
src/
  main.tsx, App.tsx      UI: Today, Study session, Phrases list
  styles.css
  data/seed.ts           phrase deck: stable, append-only IDs
  lib/scheduler.ts       3-step recall ladder, then FSRS (ts-fsrs); pure and tested
  lib/store.ts           in-memory state; progress saved per phrase to localStorage, or to the private db when hosted as a Claude artifact
  lib/speech.ts          text-to-speech and speech recognition (host capability, else Web Speech API)
  lib/text.ts            scoring of spoken and typed answers; pure and tested
  lib/claude.ts          optional host capabilities (null when not available)
.github/workflows/deploy.yml   test, build, deploy to GitHub Pages on push to main
```

Data flow: content ships in code, and only progress is stored (`{ sched, userMnemonic, updatedAt }` per phrase ID, plus a meta record with the daily cap, today's introductions and flags).

Decisions are recorded in `decisions/` (ADRs).
