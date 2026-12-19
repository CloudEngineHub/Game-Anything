# Game-Anything

For a new request to build a playable game directly, run
`npx --no-install ga start <dir> "<request>" --mode native` with the exact brief.
Start building from the brief. Ask only if a missing detail materially changes the game.
Use `--mode guided` for a requested design interview or staged approvals.
Honor any explicit mode. For model-based routing use `--mode auto` with the active
model via `--model` when known. Resume existing games with `ga next <dir>`.

For new creation flows, aim for a playable first loop in 3–5 minutes.
Run `ga serve <dir> --json` in a live session and share the unverified URL
as soon as the loop is playable. Keep building the remaining requested content.
Restart the frozen preview after edits. Skip screenshots and verification
for local play unless requested. Use `ga next <dir> --all` for formal delivery
and retain its checks. Respect explicit checkpoints and older project workflows.

Resolve paths from `npx --no-install ga where`. Follow the printed mode and current step.
For Native, read only modes/native/SKILL.md and its shared interfaces. Create directly
from the request. For Guided use ga-start at modes/guided/skills/ga-start/SKILL.md.
Host-specific setup is in integrations/HOSTS.md.
