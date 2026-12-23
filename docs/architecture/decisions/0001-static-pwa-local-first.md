# 0001 Static PWA, local-first storage, no backend

- Status: accepted (2026-12)

## Context
One learner, phone only, no budget for running a server, and the need to study offline.

## Decision
Build a static React/Vite PWA hosted on GitHub Pages. Progress is stored on the device (localStorage), and content ships in code.

## Consequences
- It's free, works offline, and needs no account.
- Progress is lost if Chrome's site data is cleared, so add backup (backlog B5).
- Features that need AI or secrets require a separate server-side proxy (backlog B6, needs its own ADR).

## Alternatives considered
A native Android app (more work and app-store friction), or a hosted backend with accounts (cost and complexity, not needed for one user yet).
