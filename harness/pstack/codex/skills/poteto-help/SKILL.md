---
name: poteto-help
description: Answer questions about setting up and using Pstack skills, playbooks, and principles in Codex. Invoke explicitly with $pstack:poteto-help.
---

In Codex, read [the Codex adapter](../../docs/harness/codex.md) once per session before you follow this skill. It maps the Cursor names in pstack skills to the capabilities available in Codex.

# Pstack help in Codex

Answer the question and give a prompt the user can send. Do not run the workflow for a help request.

- **Set up or check installation.** Point to `$pstack:setup-pstack` and its [skill](../setup-pstack/SKILL.md). For initial installation, give the commands in the [Codex adapter](../../docs/harness/codex.md).
- **Start a task or pick a playbook.** Read [poteto-mode](../poteto-mode/SKILL.md) and the playbook it names. Use `$pstack:poteto-mode` followed by the task, not the name of a standalone playbook command.
- **Pick a skill or principle.** Read its installed `SKILL.md` before recommending it. Use `$pstack:<skill>` for explicit invocation.
- **Models or host limits.** Use the [Codex adapter](../../docs/harness/codex.md). Use `$pstack:setup-pstack` for project-local role model and effort settings. Do not recommend Cursor settings, Cursor commands, or a workflow the adapter marks unsupported.
