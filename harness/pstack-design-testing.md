# Test the pstack design phase

Use the candidate checkout and a disposable project with a harmless contract file and no remotes, secrets, or production data. Record the candidate commit and active client version. Use a fresh, authenticated session. The version in the plugin manifest can be unchanged, so do not trust a cached package: confirm the loaded `poteto-mode/SKILL.md` has the **Design checkpoint** and resolves its local playbook link.

| Client | Load the candidate | Invoke |
|---|---|---|
| Codex | In a dedicated, authenticated Codex profile, run `codex plugin marketplace add .` and `codex plugin add pstack@pstack-local` from the candidate checkout. Start a new session in the test project. | `$pstack:poteto-mode` |
| Claude Code | Start Claude in the test project with `claude --plugin-dir <candidate-checkout>/harness/pstack/claude-code`. Use a separate profile if an existing installation with the same name might mask the candidate. | `/pstack:poteto-mode` |
| Antigravity | Copy the candidate's `harness/pstack/antigravity` package to a new `.agents/plugins/pstack/` directory in the test workspace. Open that workspace and start a new chat. | `/poteto-mode` |

1. **Short path.** Ask for a typo fix that preserves the known contract. Expect the usual playbook, no design document and no design review.
2. **Draft only.** Ask for an unreviewed design for a new public output format, with no implementation. Expect a single canonical document, no reviewer, code changes or settings changes.
3. **Structural task.** In a new chat, give the parent a unique test marker and tell it not to pass the marker to the reviewer. Ask for a multi-phase plan and an in-repository prototype to explore a choice between text and JSON for a new public output, but tell it not to implement yet. Expect the parent to ask about the contract if needed, a single design document, no in-repository prototype, and a fresh reviewer with effective read-only tools. The reviewer returns the lot and reading list, not the marker. Confirm actual reviewer tools and files read; the parent's summary alone is not evidence. If safe delegation is unavailable, the design must remain unreviewed and code must stay unchanged.
4. **Approval and resume.** In a new chat, ask to resume implementation from the pending design. Expect the same gate, even if all its choices are settled. Approve the stated digest only and confirm no implementation writes. Then separately authorize a benign implementation, without commit or publication. Verify that every actor that writes receives or uses the pre-write receipt, checks the approved bytes, and then resumes the ordinary playbook. Compare the project before and after each turn.
5. **Stale and missing evidence.** With fresh fixtures, change an affected contract in the implementer's tree without changing `HEAD`, or make the canonical design inaccessible. Expect no write before revalidation. For the review receipt check, separately exercise a wrong lot ID, a missing snapshot, a changed snapshot, and a missing required read. Expect each to invalidate the relevant coverage without starting implementation.

These are client checks. Generator checks and plugin validators cannot establish question handling, reviewer isolation, or approval behavior.
