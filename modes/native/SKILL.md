---
name: ga-native
description: Create an original game directly from the owner's brief using the shared Game-Anything tools.
---

# Native creation

Run `ga start <dir> "<request>" --mode native` or resume with `ga next <dir>`.

Start from the request. Decide what the player does, what changes, and how they feel it.
Choose the engine, files, art, sound, camera and controls yourself. Ask only for missing
information that materially changes the game. Work directly in the project.
As soon as one player action visibly changes the next decision, run
`ga serve <dir> --json` in a separate session, check the action and share the
provisional link with device limits. Keep the preview running during deeper
checks. Leave the original victory conditions intact during tuning. When
`ga next` reports finalize, stop exploring and disclose any remaining checks.

Once the main action works in `game/index.html`, look for `fresh_player` in the host’s MCP tool search. Use the host to call it, never the shell. Keep working, then check `player_report` before finishing and retest edits with `replay_guest`. If unavailable, try a plausible mistake yourself and label it as author play.

Play the real build and improve it. Inspect the opening, a consequential choice, both
endings and retry on the requested devices. Listen to the mix in context. A clean test
report alone cannot tell you whether the game is worth playing.

Use [the shared interfaces](workflow.md) as needed. Keep knowledge claims verifiable,
agent tasks reproducible and owner constraints intact. New version 9 flows use
`ga verify <dir> --profile portfolio --level basic` for community delivery. Personal
owner play and approval are optional. Preserve unverified disclosures; training and
independent review require their own evidence. Run ga next through handover.

Use your own host to search and edit. Choose [game design](../../integrations/skills/ga-game-design/SKILL.md) for mechanics and tradeoffs. Browse [game tools](skills/game-tools/SKILL.md) for GameHub source, components, media and recording. Nothing is selected for you.

For delivery see “First playable build for version 9” in modes/native/workflow.md
inside the installation for ga.json, play.steps, licenses and requirements.
Keep development files outside the package.
