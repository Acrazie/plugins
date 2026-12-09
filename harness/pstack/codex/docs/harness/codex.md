# pstack in Codex

The Codex package ships the pstack skills and playbooks with a host adapter. It does not install Cursor tools, standalone agent definitions, hooks, or MCP servers. The bundled README, guide, and `poteto-help` describe upstream pstack. When answering Codex setup or usage questions, use this page instead of their Cursor commands.

## Install from a local checkout

From the repository root, add its local marketplace and install the plugin:

```sh
codex plugin marketplace add .
codex plugin add pstack@pstack-local
```

Open a new Codex session and enter `$pstack:poteto-mode` followed by your task. Use `$pstack:<skill>` for another bundled skill. Skills that require explicit invocation in Cursor also require it in Codex. The Cursor-only `setup-pstack` skill is not installed. For a read-only smoke test in the CLI:

```sh
codex -a never exec --sandbox read-only '$pstack:poteto-mode Describe the smallest way to compare two names in memory. Answer only; do not write files, delegate, or make external changes.'
```

## Map the Cursor instructions

Apply this mapping to the skill, its playbooks, and any worker brief. Use only tools available in the session and follow the current user authorization, sandbox, and approval rules. A skill's autonomy instructions do not grant permission to publish, merge, delete, schedule, or access unrelated data.

| Cursor instruction | Codex equivalent or limit |
| --- | --- |
| Run a named pstack skill or a pstack slash command | Read the installed `skills/<name>/SKILL.md` before following it. Use the local package's paths for sibling skills, playbooks, and guide pages. When giving the user a command, use `$pstack:<name>`. |
| `AskQuestion`, todo list, `Grep`, `Glob` | Use a session question tool or ask in chat. Use the plan tool if offered, otherwise keep the checklist in chat. Use the available file-reading and search tools. |
| `Task`, `generalPurpose`, `poteto-agent`, `comment-sicko` | If delegation is allowed and a Codex subagent tool is available, use a generic agent and include the absolute path to the skill and the applicable instructions in `agents/` as prompt material. Keep the kickoff rule from poteto-mode (`worker.md` first). The Markdown agents are not native Codex agent types. If independence is required and delegation is unavailable, report the check as unverified. |
| `readonly`, `environment`, `cloud_base_branch`, `run_in_background`, `resume`, `file_attachments` | Do not pass Cursor fields. Use only equivalent behavior offered by the current Codex tool. Put file paths in the brief, use actual read-only permissions if required, and require isolated checkouts for concurrent writers. Do not equate local agents with Cursor cloud agents. |
| Cursor model slugs, role rules, `setup-pstack` | Do not write or read `~/.cursor/rules/pstack-models.mdc` for Codex. Codex has no pstack role setup; `setup-pstack` is excluded. Use the session default unless a supported model is explicitly selected. Do not claim cross-vendor verification when it did not run. |
| `.cursor/skills`, `~/.cursor/skills`, always-applied rules | For Codex skill authoring or maintenance use the applicable `.agents/skills` location; use `AGENTS.md` for applicable project instructions. Do not edit cached plugin files. |
| Cursor `create-skill`; `cursor-team-kit` `/deslop`, `control-ui`, `control-cli` | Use the Codex skill authoring workflow or a suitable session-native driver if available. If absent, name the omitted check; do not call it passed. |
| Built-in PR tools and Bugbot | Use the forge tools already named in the playbook when available and authorized. Treat existing Bugbot comments as ordinary review threads. Starting or configuring Bugbot is not part of this package. |
| Cursor Automations, `update_state`, `SendToUser`, webhooks, `/loop`, custom modes and cloud workers | No equivalent is configured by this package. Do not create a replacement automation, install another integration, or silently change execution scope. |
| Cursor transcript directories, cloud URLs, trace formats and Cursor-specific cleanup | Do not search Cursor directories or scan unrelated chats. Use only session evidence with confirmed scope and compatible format. Do not run `scripts/worktree-audit.sh` or the Worktree and Simulator Cleanup playbook in Codex: the script reads Cursor state and cannot verify Codex worktree usage. |

For a missing Cursor-only capability, say `Skipped in Codex: <step>. <reason>.` Continue only when later steps do not depend on it. If a capability is essential (for example a Cursor routine in `make-bot-ui`, a cloud fleet in `autopilot-full`, or compatible transcripts in a forensic workflow), stop that workflow and report what is missing. Do not claim parity for those workflows or silently substitute a different test, model panel, or unattended run.

## Maintain the package

Edit shared workflows under `pstack/` and host-specific instructions in `harness/pstack-codex.md`. Do not edit files under `harness/pstack/codex/` by hand. From the repository root:

```sh
node scripts/generate-pstack-harness-trees.mjs
node scripts/generate-pstack-harness-trees.mjs --check
```

See the Codex [plugin packaging](https://developers.openai.com/codex/plugins/build) and [skill invocation](https://developers.openai.com/codex/skills) docs.
