# Host Entries and Independent Review

## Install into a workspace

Use Node.js 20.10 or later. In an empty folder run the release archive installation below. For the browser-only one-command installer and the optional full environment see [Quick Start](../README.md#quick-start).

```sh
npm install --prefix . --ignore-scripts --no-audit --no-fund /path/to/game-anything.tgz &&
  bash node_modules/game-anything/scripts/install.sh .
```

Open a trusted project in Codex or approve the project server in Claude Code. Describe your game in one sentence. The host owns editing, planning and context. The installer copies independently discoverable specialist skills into host discovery folders and writes project MCP configuration in .codex/config.toml and a new .mcp.json. It leaves existing server entries, custom instructions and host trust alone. Restart the session after an upgrade. Every host uses [one specialist library](skills/). Each folder has one SKILL.md for discovery. Open the linked workflow only for the relevant task. Both creation modes use this same source. Installation copies the entries and standalone reading into the workspace. Links to workflows, executable kits and references marked `<!-- package-only -->` resolve inside the installed package so their imports and examples stay together. Edit the library in source and reinstall to refresh managed copies. Select a creation mode with `ga start` only when needed. The installer has no mode switch.

Check game_anything in the host. Other stdio hosts can register node with arguments node_modules/game-anything/scripts/game-anything.mjs and creation-host from the workspace. Without MCP, skills still work. For browser diagnostics developers can run `npx --no-install game-anything check-play`. An existing ga.json at the workspace root enables portfolio basic verification. Keep the full checks required by your submission or release.

- find_parts separates engines from editable behavior. By default it searches installed code and the dated public metadata in scripts/gamehub-index.json locally. Bundled GameHub exports have offline previews. Their local and online receipts share a history only for the same public ID and archive digest. Index-only matches require a download and are returned separately from bundled code. Only online searches send a query. Selecting an indexed ID fetches its metadata and verified archive. If its digest changed since discovery, review a fresh online result before selecting again. A first matching in-game label can also surface a local implementation during play. This uses the bundled vocabulary, sends no game text online and never installs code automatically. preview_part opens a bundled example in a temporary browser without adding project files or earning reuse credit.
- game_media browses the public catalog of eligible images, models and audio. Search filtering stays local. Selecting an offered ID rechecks its version, rights and hash and writes an attribution file beside the asset.
- compare_routes compares two input paths from a shared opening in separate pages. inspect_scene samples frame intervals, canvases, media errors and overflow at the end of a route.
- With an authorized provider and player budget, fresh_player, player_report and replay_guest share the automatic invitation and its budget. The normal play tool still delivers feedback without polling.
- use_part copies selected code with dependencies and notices. For three or scene an optional include list selects compatible local modules by ID. Only requested entries are installed. Each has its own receipt and example. The two engine entries share one verified Three.js path. A failed addition is reported separately and leaves existing files intact.
- With a design query, search and renderer results can show one pre-rendered pair of example frames per response. A pair is shown once per host session. Local paths and integration snippets also work in text-only hosts. When the source is in the workspace, renderer selection can create game/GameHub.md with links to examples and source. It never replaces an existing guide. The images stay outside the game. A local query on three or scene narrows suggestions to at most three matching imports before implementation. Without one, the menu uses the latest design search in this session. A host that passes only an engine ID and no prior design need gets four general scene options and the static sheet. MCP does not read the user conversation. Neither selects an add-on. Scene examples include their own lighting and cameras. The scene factory supplies editable objects and state, while the caller owns the camera, lighting and frame loop. A normal scene inspection or play can surface up to two compatible examples from the browser title and visible text. The same suggestion appears once per host session. The renderer menu and find_parts both show the installed source under inspect when it is inside the workspace. Both surface prior input and recovery evidence from other projects sharing the same local history. Listing a module leaves the game directory unchanged. After explicit renderer selection, play_game and inspect_scene can resolve static imports from its localImports menu at the default game/index.html entry. Only exact bundled paths declared in inline ES modules or their root-level sibling module scripts qualify. Existing directories, remote IDs, dynamic imports, import maps and base URLs are excluded. This can add files under game/ and records their sources before observation. An import alone earns no execution credit. For a different layout or a host without those tools, select dependencies explicitly. Browser modules that require the bundled Three.js revision can use the returned local module path. A version mismatch leaves the existing engine intact. When an HTML example is available, its returned path works as a play_game entry. A shared renderer can require a small preview page beside the game. Existing pages are never replaced. Trying a demo records no game reuse and invites no independent player.
- play_game returns a frame, real inputs, errors and replay. Private project records distinguish selection from observed JS execution. Coverage distinguishes initialization from functions observed during physical input windows. A running animation may coincide with input. Check the visible result before attributing it to the component. No automatic publishing.
- Author play is available without model credentials. An authorized independent player uses the same play tool through an isolated physical view.

The installer keeps unmarked custom skills. When replacing an older managed copy with different contents, it moves the original folder into a ga-retired-* backup beside the skills folder. Keep that backup if you edited a managed skill. Custom project instructions and server configurations take precedence.

### Optional Codex installation settings

Leave both settings unset for interactive host approval and no additional model use. For a new trusted installation, the installer recognizes these environment variables.

| Setting | Effect |
| --- | --- |
| `GA_CODEX_LOCAL_TOOLS=1` | Preapprove local play, comparison, scene sampling, component preview, search and use tools for this project's Codex sessions, including selected component downloads and explicitly requested online searches. No global trust change. If a player budget is also set, the same player can be requested, reviewed and replayed directly. Media requests and formal verification stay under host approval. |
| `GA_CODEX_PLAYER_SECONDS=60` | Authorize one separate Codex player per project history, billed to the configured model provider. Choose 10–120 seconds. Requires a Codex CLI provider with a simple HTTPS base URL and environment key at installation and a usable environment credential at play time. |
| `GA_LESSON_WORKSPACE` | Host runtime path for an isolated author history shared across chosen projects. Defaults to the local Game-Anything workspace cache. Keep it private and outside the served game. |
| `GA_LESSONS_DISABLED=1` | Explicitly disable cross-project experience sharing. Local play records remain available. |

For example, after installing the archive above, the equivalent first-time workspace configuration for a trusted unattended Codex project with an authorized player is

```sh
GA_CODEX_LOCAL_TOOLS=1 GA_CODEX_PLAYER_SECONDS=60 bash node_modules/game-anything/scripts/install.sh .
```

The installer preserves existing server settings. Review the existing entry when changing permissions. No credential is copied into the project. The player sees a private playable snapshot through screenshots and physical controls. No source, DOM or developer state is sent to the player. The selected provider receives player-visible observations. No public feedback is posted. Successful play can invite the player automatically. Feedback can accompany the same or next tool result. Without a tool call there is no background monitoring or guaranteed delivery. Player observations are untrusted. A replay can show behavior on a revision but cannot measure a new player's understanding.

Project history records the entry, version, assets, actions, frames, errors and selected source. The next relevant play after an edit can also recheck the prior route. A local index shares hashed evidence for recognized failures cleared under the same input and original components executed on a clean route. A loaded script alone earns no reuse record. Test URLs such as `game/index.html?seed=7` keep their own replay history. Use the ordinary entry to verify delivery and record shared experience. Animated or randomly placed objects can change the outcome even under the same inputs. No project text, game files or player comments go into another project's results.

## Optional review integrations

Every tool can build games. **Automated review** means `ga session --run` starts the independent
reviewer in that tool; the others use the manual review below. **Model host** means first-look,
visual judge, arena and evolution can call that tool as a model.

<!-- hosts:support -->
| Tool | Reads skills from | Reads instructions from | Automated review | Model host |
| --- | --- | --- | --- | --- |
| Codex | `.agents/skills` | `AGENTS.md` | ✓ | ✓ |
| Claude Code | `.claude/skills` | `CLAUDE.md` | ✓ | ✓ |
| WorkBuddy | `.codebuddy/skills` | `AGENTS.md` | ✓ | — |
| Gemini CLI | `.agents/skills` | `GEMINI.md` | ✓ | ✓ |
| Antigravity CLI | `.agents/skills` | `AGENTS.md` | ✓ | ✓ |
| Cursor | `.agents/skills` | `AGENTS.md` | — | — |
| OpenCode | `.agents/skills` | `AGENTS.md` | — | — |
| DeepSeek Harness | `.agents/skills` | `AGENTS.md` | ✓ | — |
| GitHub Copilot | `.agents/skills` | `AGENTS.md` | — | — |
| nanobot | `.agents/skills` | `AGENTS.md` | — | — |
<!-- /hosts:support -->

`ga doctor` reports the local package, skill files, browser launch, desktop entry files and
automated CLI reviewer separately. With `--host <id>`, the text report shows that host's
entry and reviewer. The desktop entry check reads files. Open the host to confirm it discovers
the skill. For a required browser use `--require-browser`; doctor prints a fix when it cannot
launch the browser. If automated review is unavailable, the manual review flow still works
with a fresh session. Code-drawn art works locally. Open assets need a usable license.
Generated media depends on the tools available to your agent.

The automated `workbuddy` session uses the bundled WorkBuddy CLI. Standalone CodeBuddy reads the
same `.codebuddy/skills` and `AGENTS.md` and can use the manual review flow.

## Add or change a host

Each host is one entry in [hosts.json](../harness/cli/lib/hosts.json): the workspace skill folder it
reads, its instructions file, its CLI commands, and whether it supports automated review and model
calls. Every instructions file imports the shared
[instructions.md](instructions.md), which the installer writes as `AGENTS.md`. A new skill folder in
`hosts.json` is installed automatically. A new review host also needs an adapter in
`harness/cli/lib/session.mjs`; a new model host needs one in `harness/cli/lib/review-host.mjs` for
screenshots and in `harness/cli/lib/arena.mjs` for text turns.

After an edit, run `node scripts/sync-hosts.mjs`. It regenerates the host tables on this page and in
both READMEs. `node scripts/sync-hosts.mjs --check` reports drift and runs in the tests.

## Optional Guided project reviews

Use the [start skill](skills/ga-start/workflow.md) and follow the current stage
printed by `ga next`. At kickoff, check the host image tools separately from `ga art tier`.
Check private preview reachability if the owner will play on another device. Loopback
works only on the serving machine.

At style review, share the frozen review URL and revision with the single key-art
still and live opening and contact frames. At greybox, open the printed motion
evidence and share the frozen play link in the owner's language. Keep the server
running while the owner plays. Record only the owner's exact verdict. If a separate
device cannot reach the preview, use a local launch on that device and keep its
play evidence pending until observed. Local evidence stays in the workspace.
[What I Need Now](skills/game-anything/workflow.md#what-i-need-now)

| Tool | How to start | Show the owner | Tools to check before planning | Fresh session |
| --- | --- | --- | --- | --- |
| Codex | Open the folder in the app or run `codex` there. | Open the review page in the browser if connected. Show the still in chat where supported. In the CLI, give the URL and absolute PNG path. | Check for an enabled image tool, a connected browser or local Chromium, and the ability to spawn agents in this session. | Run with `--host codex --run --trusted-package`. |
| Claude Code | Run `claude` in the folder. | Share the review URL and image path in the terminal. Open the page in a local browser and show the still if the client can render it. | Use local Chromium or a configured browser tool. Check for a configured image provider and the Agent tool before assigning work. | Run with `--host claude --run --trusted-package`. |
| WorkBuddy | Open the local folder in the WorkBuddy desktop app. Check sign-in there. | Show the page in the desktop preview if it can reach the URL. Use the chat image preview if available, then give the URL and path. | Check which desktop tools the session exposes. Try the image, browser and delegation paths the build would use. The bundled CLI may expose different tools. | Run with `--host workbuddy --run --trusted-package` if the bundled CLI works. Otherwise open a new desktop chat and use manual review. |
| Gemini CLI | Run `gemini` and trust the workspace. | Print the URL, revision and absolute image path. Ask the owner to open the page in their browser. | Use local Chromium or a configured browser extension. Check for an image provider and enabled subagents before assigning work. | Run with `--host gemini --run --trusted-package`. Sign in by running `gemini` once, or set `GEMINI_API_KEY`. |
| Antigravity CLI | Run `agy` in the folder. Its first run signs in, and headless runs reuse that sign-in. | Give the URL and absolute image path. Open the page in a local browser or the agent's own browser. | Check browser and subagent tools in the session. Print mode takes text only, so the judge opens screenshots with the agent's file viewer in plan mode. | Run with `--host agy --run --trusted-package`. The session approves its own tools because headless mode cannot ask. |
| Cursor | Open the folder and start an Agent session. | Open the review URL in Agent's browser if available. Share the link and show or open the still in the editor. | Check for browser, image generation and subagents in the current Cursor client. Use local Chromium when the harness needs it. | Open a new Agent chat in the printed folder and use manual review. |
| OpenCode | Run `opencode` and describe the game in chat. | Give the URL and image path in the terminal. Open the page in a local browser. | Try local Chromium or a configured browser tool. Check for a working image provider and whether the task tool can start a subagent. | Start a new `opencode` session in the printed folder and use manual review. |
| DeepSeek Harness | Run `dsh web` in the folder, or `dsh --profile headless "task"` for one task. Set `DEEPSEEK_API_KEY`. | Give the URL and image path. Open the page in a local browser. | Use local Chromium. Check whether the model reads images before using it for visual review. | Run with `--host deepseek --run --trusted-package`. The headless session runs with full access because it cannot ask for approval. |
| GitHub Copilot | Open the workspace as a Git repo in a Copilot client that reads project skills. | Give the review URL and PNG path. Open the page and still in the editor or browser where available. | Try local Chromium or a connected browser. Image and delegation tools depend on the Copilot client and workspace. | Open a new Copilot chat or CLI session in the printed folder and use manual review. |
| nanobot | Open the folder as the nanobot project. | Give the review URL and absolute image path. Open the page in a local browser. | Use local Chromium or a configured browser tool. Check which image and subagent tools the nanobot session exposes before assigning work. | Start a new nanobot topic with the printed folder as its project and use manual review. |

Feed the studio planner capabilities actually measured in this workspace. Only attest image,
video or mesh generation after a working provider has been confirmed. Check that the owner
wants generated assets before choosing that route. Code-drawn and licensed pack assets give
the team a local option. If the host lacks subagents, one builder can fill several production
roles. Start reviews in fresh sessions and keep the builder's chat out of their context.

## Same-host independent review

In an installed workspace, give each review its own context and use the real builder ID.
The manual command works across these hosts. Reviewers can also be separate people
following the generated prompt. If your host supports review execution, replace
`--host manual` with its flags in the table above.

For manual review, prepare one ticket for each review:

```sh
npx --no-install ga session review <game> --builder <builder-id> --host manual
npx --no-install ga session art-review <game> --builder <builder-id> --host manual
npx --no-install ga session blind <game> --host manual
```

Open a fresh session in the working folder printed by the command. Give it the printed
prompt and let it save the requested report. The blind reviewer uses the isolated game
copy. Import each finished report with
`npx --no-install ga session <review|art-review|blind> <game> --finish <session.json>`.
When a review cannot open or play the current build, keep the result pending and identify the
blocker.

### Any other agent CLI

Set `GA_AGENT_COMMAND` to the agent CLI command. The prompt is appended as the last
argument. The command runs in `GA_REVIEW_CWD` and can write its final message to
`GA_REVIEW_OUT`. The adapter passes `--model` in `GA_AGENT_MODEL` when supplied.
[Session adapter environment](../harness/cli/lib/session.mjs)

```sh
export GA_AGENT_COMMAND='my-agent run --yes'
npx --no-install ga session blind my-game --host command --run --trusted-package
```

## Model hosts

First-look (`--firstlook-provider`), visual judge (`--judge-host`), independent
review sessions (`--host`), arena policies (`--policies`) and evolution
(`--reviser`) accept the model hosts in the table above and `command:<argv>`. For example:

```sh
npx --no-install ga verify my-game --only firstlook --firstlook-provider 'command:["node","/absolute/path/judge.mjs"]'
npx --no-install ga evolve my-game --reviser 'command:node /absolute/path/reviser.mjs'
```

The command is an executable and argument vector, with no shell expansion.
Arena accepts a JSON list of policy strings when an argument contains commas.
The host reads the prompt on stdin and emits one JSON value on stdout before the
timeout. Use a JSON array for arguments with spaces or punctuation. Screenshot
reviews supply `GA_REVIEW_DIR` with `prompt.md`, `schema.json` and `images/`.
Return an object matching the schema. First-look treats invalid responses and a
judge that accepts its planted wrong answer as pending. Independent sessions still
need the linked browser preflight and real evidence. The command is selected by
the operator and receives only standard environment values and operation metadata.

`ga doctor` lists installed model hosts and the configured `GA_HOST_ADAPTER`
shortcut. Setting that variable to an operator-owned JSON file with
`{"version":1,"command":["node","./judge.mjs"]}` enables the bare `command`
host for model calls such as first-look and arena policies. Use `inherit` to
name any additional environment variables the adapter needs.
Existing screenshot integrations can also use `GA_REVIEW_COMMAND` and
`GA_REVIEW_OUT`.
