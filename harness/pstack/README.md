# pstack harness tree

This folder is generated from `pstack/skills`, `pstack/agents`, `pstack/docs/guide`, `pstack/docs/harness/claude-code.md`, `pstack/README.md`, `pstack/LICENSE`, and `pstack/plugin.json`. Do not edit it by hand.

Cursor uses `pstack/` directly, and Claude Code installs `claude-code/` with host-specific sources from `harness/pstack-claude-code/`. The tree leaves out the rest of `pstack/`, such as `pstack/automations` and `pstack/assets`. A relative link to a pstack file that the tree leaves out points at that file on GitHub `main` instead.

Codex installs `codex/`, generated from the same shared workflows and the [Codex adapter](../pstack-codex.md), with Codex-specific skills from `harness/pstack-codex/`. Its marketplace is `.agents/plugins/marketplace.json`.

Antigravity installs `antigravity/` directly, with the [Antigravity adapter](../pstack-antigravity.md) and host-specific sources from `harness/pstack-antigravity/`.

The three generated packages share the [design phase](../pstack-design-phase.md) and [workflow overrides](../pstack-shared/) at the poteto-mode entry point. Every change needs an approved spec; PRs report evidence per criterion. Cursor does not load these overrides. See [client test scenarios](../pstack-design-testing.md).

After editing those sources, run `node scripts/generate-pstack-harness-trees.mjs` from the repository root and commit the result.
