---
name: poteto-help
description: Help users install and use pstack skills and playbooks in Google Antigravity. Invoke explicitly with /poteto-help.
disable-model-invocation: true
---

In Antigravity, read [the Antigravity adapter](../../docs/harness/antigravity.md) once per session before following this skill.

# Pstack help in Antigravity

Answer the question and provide a prompt the user can send. Do not run the workflow for a help request.

- **Install or check pstack.** Use the [Antigravity adapter](../../docs/harness/antigravity.md) for installation and [`/setup-pstack`](../setup-pstack/SKILL.md) for a read-only check.
- **Start a task.** Read [poteto-mode](../poteto-mode/SKILL.md) and its matching playbook. Give `/poteto-mode` followed by the task, not a standalone playbook command.
- **Pick a skill or principle.** Read its installed `SKILL.md` before recommending `/<skill-name>`.
- **Models and limits.** Use the adapter. Do not suggest Cursor-specific settings, tools, or installation paths.
