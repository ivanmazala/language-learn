---
name: feature
description: Run the virtual team on one feature from idea to release - project manager, business analyst, architect, developer, QA tester. Use when the user asks to build, plan or ship a feature with the team, e.g. "/feature speaking exam practice" or "/feature B3" for an existing backlog item.
---

# Team workflow for one feature

The main session coordinates. Subagents cannot call each other, so call each one in turn with the Agent tool, pass it the file paths it needs, and read its result before the next step. All handoffs go through files in `docs/`.

Input: `$ARGUMENTS`, a feature idea or a backlog ID.

## Steps
1. **Project manager** (`project-manager`): find or create the backlog item in `docs/backlog.md`, set it to "in progress", confirm priority and scope.
2. **Business analyst** (`business-analyst`): write `docs/specs/<ID>-<slug>.md` with user stories and acceptance criteria.
   - If it returns open questions that block the work, **stop and ask the user** before going on.
3. **Architect** (`architect`): add `## Technical design` to the spec, and an ADR if a significant decision is made.
4. **Developer** (`developer`): implement the spec, with tests, until `npm test` and `npm run build` pass.
5. **QA tester** (`qa-tester`): verify every acceptance criterion and write `docs/qa/<ID>-report.md`.
   - If QA reports blocker or major defects, send the report back to the developer, then re-run QA. Stop after 2 rounds and ask the user.
6. **Project manager**: mark the item done (or note what was deferred) in `docs/backlog.md`.
7. **Main session**: commit on the working branch and push. Open a pull request and merge it only if the user asked for that in this conversation. Merging to `main` deploys to the live app.

## Shortcuts
- A small bug fix or wording change can skip steps 2–3: developer, then QA.
- Content-only changes (new phrases) go business analyst (writes and checks the Dutch), then developer, then QA.

## Report to the user
One short summary: what shipped, the QA result, what the learner should check on the phone, and the next recommended backlog item.
