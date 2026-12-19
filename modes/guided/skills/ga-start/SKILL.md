---
name: ga-start
description: Start, resume or polish an original Game-Anything game. Resolve the project's creation mode before reading craft guidance. Not for general coding requests.
---

# Start a Game-Anything Game

For a new request to build a playable game directly, run
`npx --no-install ga start <dir> "<request>" --mode native` with the exact brief.
Start building from the brief. Ask only if a missing detail materially changes the game.
Use `--mode guided` for a requested design interview or staged approvals.
Honor any explicit mode. For model-based routing use `--mode auto` with the active
model via `--model` when known. Resume existing games with `ga next <dir>`.

Follow the printed mode. For Native read [Native creation](../../../native/SKILL.md).
For Guided continue with [the Game-Anything workflow](../game-anything/SKILL.md#what-i-need-now).

For new projects share the unverified `ga serve <dir> --json` link as soon as
the first loop works. Skip verification for local play unless requested.
Continue building the remaining content. Use `ga next <dir> --all` for formal delivery.

For a change after delivery use `ga start <existing-dir> "<change>"`.
See [Guided setup and checkpoints](guided.md) only for Guided projects.
