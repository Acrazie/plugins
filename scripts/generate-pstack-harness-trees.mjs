#!/usr/bin/env node

import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PSTACK = join(ROOT, "pstack");
const SKILLS = join(PSTACK, "skills");
// Outside pstack/ so Cursor, which copies the whole plugin folder, does not install this tree too.
const OUT = join(ROOT, "harness", "pstack");
const CLAUDE = "claude-code";
const CODEX = "codex";
const ANTIGRAVITY = "antigravity";
const ADAPTER = "docs/harness/claude-code.md";
const CODEX_ADAPTER = "docs/harness/codex.md";
const ANTIGRAVITY_ADAPTER = "docs/harness/antigravity.md";
const CLAUDE_OVERRIDES = join(ROOT, "harness", "pstack-claude-code");
const CODEX_OVERRIDES = join(ROOT, "harness", "pstack-codex");
const ANTIGRAVITY_OVERRIDES = join(ROOT, "harness", "pstack-antigravity");
const CODEX_ADAPTER_SOURCE = join(ROOT, "harness", "pstack-codex.md");
const ANTIGRAVITY_ADAPTER_SOURCE = join(ROOT, "harness", "pstack-antigravity.md");
const DESIGN_PHASE = "skills/poteto-mode/playbooks/design-phase.md";
const DESIGN_PHASE_SOURCE = join(ROOT, "harness", "pstack-design-phase.md");
const GUIDE = "docs/guide";
const COMMAND = "node scripts/generate-pstack-harness-trees.mjs";
const GITHUB = "https://github.com/cursor/plugins";
const LINK = /\]\(([^)\s]+)\)/g;
const README = `# pstack harness tree

This folder is generated from \`pstack/skills\`, \`pstack/agents\`, \`pstack/${GUIDE}\`, \`pstack/${ADAPTER}\`, \`pstack/README.md\`, \`pstack/LICENSE\`, and \`pstack/plugin.json\`. Do not edit it by hand.

Cursor uses \`pstack/\` directly, and Claude Code installs \`${CLAUDE}/\` with host-specific sources from \`harness/pstack-claude-code/\`. The tree leaves out the rest of \`pstack/\`, such as \`pstack/automations\` and \`pstack/assets\`. A relative link to a pstack file that the tree leaves out points at that file on GitHub \`main\` instead.

Codex installs \`${CODEX}/\`, generated from the same shared workflows and the [Codex adapter](../pstack-codex.md), with Codex-specific skills from \`harness/pstack-codex/\`. Its marketplace is \`.agents/plugins/marketplace.json\`.

Antigravity installs \`${ANTIGRAVITY}/\` directly, with the [Antigravity adapter](../pstack-antigravity.md) and host-specific sources from \`harness/pstack-antigravity/\`.

The three generated packages share the [design phase](../pstack-design-phase.md) at the poteto-mode entry point. Cursor does not load it. See [client test scenarios](../pstack-design-testing.md).

After editing those sources, run \`${COMMAND}\` from the repository root and commit the result.
`;

const TERMS = [
  { key: "`Task`", re: /`Task`|\bTask (tool|subagent|call)/ },
  { key: "`AskQuestion`", re: /AskQuestion/ },
  { key: "todolist", re: /\btodo ?list\b/i },
  { key: "generalPurpose", re: /generalPurpose/ },
  { key: "poteto-agent", re: /poteto-agent/ },
  { key: "comment-sicko", re: /comment-sicko/ },
  { key: "`readonly: true`", re: /readonly: (true|false)|readonly\/Ask/ },
  { key: "`environment: \"cloud\"`", re: /environment: "(cloud|local)"/ },
  { key: "cloud_base_branch", re: /cloud_base_branch/ },
  { key: "`run_in_background: true`", re: /run_in_background/ },
  { key: "`resume`", re: /`resume`/ },
  { key: "`file_attachments`", re: /file_attachments/ },
  { key: "claude-", re: /\bclaude-[a-z]+-\d/ },
  { key: "grok-", re: /\bgrok-\d/ },
  { key: "gpt-", re: /\bgpt-\d/ },
  { key: "inherit-parent", re: /inherit-parent/ },
  { key: "pstack-models.mdc", re: /pstack-models\.mdc/ },
  { key: ".cursor/skills/", re: /\.cursor\/skills/ },
  { key: "~/.cursor/plugins/", re: /\.cursor\/plugins|\.cursor-plugin/ },
  { key: ".cursor/rules/", re: /\.cursor\/rules|always-applied rule/ },
  { key: "agent-transcripts", re: /agent-transcripts|\.cursor\/projects/ },
  { key: "Cursor-only features", re: /Bugbot|Cursor [Aa]utomation|cursor\.(sh|com)\/automations|[Cc]loud [Aa]gent|built-in PR tool/ },
];
const ROUTE_KEY = "Run another pstack skill";
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function file(path) {
  return { bytes: readFileSync(path), executable: (statSync(path).mode & 0o111) !== 0 };
}

const skills = readdirSync(SKILLS).filter((name) => existsSync(join(SKILLS, name, "SKILL.md")));

function classify(skill) {
  const dir = join(SKILLS, skill);
  const others = skills.filter((name) => name !== skill).join("|");
  const route = new RegExp(`the \\*\\*(?<bold>${others})\\*\\* skill|\`/(?<command>${others})\``, "g");
  const linksToSkill = (line, name) => line.includes(`(../${name}/`);
  const namesBareSkill = (line) =>
    [...line.matchAll(route)].some(({ groups }) => !linksToSkill(line, groups.bold ?? groups.command));
  const usesCursorNames = new Set();
  for (const path of walk(dir).filter((path) => path.endsWith(".md"))) {
    const text = readFileSync(path, "utf8");
    for (const term of TERMS) if (term.re.test(text)) usesCursorNames.add(term.key);
    if (text.split("\n").some(namesBareSkill)) usesCursorNames.add(ROUTE_KEY);
  }
  const text = readFileSync(join(dir, "SKILL.md"), "utf8");
  const wrap = usesCursorNames.size > 0 && /^# /m.test(text);
  return { usesCursorNames, wrap };
}

const classes = new Map(skills.map((skill) => [skill, classify(skill)]));
const problems = [];
const users = new Map();
for (const [skill, { usesCursorNames, wrap }] of classes) {
  if (usesCursorNames.size > 0 && !wrap) problems.push(`skills/${skill}/SKILL.md uses Cursor names but has no H1`);
  for (const key of usesCursorNames) users.set(key, [...(users.get(key) ?? []), skill]);
  // Cursor runs a skill by its folder name and Claude Code lists it by its frontmatter `name`, so the two must match. The Agent Skills spec limits both to SKILL_NAME.
  const frontmatter = readFileSync(join(SKILLS, skill, "SKILL.md"), "utf8").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const name = frontmatter.match(/^name:(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
  if (name !== skill) problems.push(`skills/${skill}/SKILL.md has name ${JSON.stringify(name ?? "")}, not its folder name ${skill}`);
  if (!SKILL_NAME.test(skill) || skill.length > 64) problems.push(`skills/${skill} is not lowercase words joined by hyphens, at most 64 characters`);
}
const adapter = readFileSync(join(PSTACK, ADAPTER), "utf8");
for (const [key, using] of users) {
  if (!adapter.includes(key)) problems.push(`Claude Code adapter has no row for ${key}, used by ${using.join(", ")}`);
}
for (const problem of problems) console.log(`FAIL ${problem}`);
if (problems.length > 0) process.exit(1);

// The pstack-relative path that a relative link in `from` points at, if that path exists.
function resolve(from, href) {
  const target = href.replace(/[#?].*/, "");
  if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) return undefined;
  const path = posix.join(posix.dirname(from), target).replace(/\/$/, "");
  return existsSync(join(PSTACK, path)) ? path : undefined;
}

function has(files, path) {
  return files.has(path) || [...files.keys()].some((key) => key.startsWith(`${path}/`));
}

function applyWorkflowOverrides(files, source) {
  for (const skill of ["poteto-help", "setup-pstack"]) {
    files.set(`skills/${skill}/SKILL.md`, file(join(source, `${skill}.md`)));
  }
  for (const playbook of ["session-pickup.md", "worktree-cleanup.md"]) {
    files.set(`skills/poteto-mode/playbooks/${playbook}`, file(join(source, "playbooks", playbook)));
  }
}

function render(tree) {
  const copies = [
    ...walk(SKILLS),
    ...(tree === ANTIGRAVITY ? [] : walk(join(PSTACK, "agents"))),
    ...walk(join(PSTACK, GUIDE)),
    join(PSTACK, "README.md"),
    join(PSTACK, "LICENSE"),
  ];
  const files = new Map(copies.map((path) => [relative(PSTACK, path), file(path)]));
  const manifest = file(join(PSTACK, "plugin.json"));
  if (tree === CLAUDE) {
    applyWorkflowOverrides(files, CLAUDE_OVERRIDES);
    files.set("agents/poteto-agent.md", file(join(CLAUDE_OVERRIDES, "agents", "poteto-agent.md")));
    files.set("agents/design-reviewer.md", file(join(CLAUDE_OVERRIDES, "agents", "design-reviewer.md")));
    const adapter = file(join(PSTACK, ADAPTER));
    const review = file(join(CLAUDE_OVERRIDES, "design-review.md"));
    files.set(ADAPTER, { ...adapter, bytes: Buffer.concat([adapter.bytes, Buffer.from("\n"), review.bytes]) });
    files.set("plugin.json", manifest);
    files.set(".claude-plugin/plugin.json", manifest);
    const line =
      `In Claude Code, read [the Claude Code adapter](../../${ADAPTER}) once per session before you follow this skill. ` +
      "It maps the Cursor names in pstack skills to Claude Code.";
    for (const [skill, { wrap }] of classes) {
      if (!wrap) continue;
      const path = `skills/${skill}/SKILL.md`;
      const entry = files.get(path);
      entry.bytes = Buffer.from(entry.bytes.toString("utf8").replace(/^(# .*)\n+/m, `$1\n\n${line}\n\n`));
    }
  } else if (tree === CODEX) {
    files.set(CODEX_ADAPTER, file(CODEX_ADAPTER_SOURCE));
    const { name, version, description, keywords } = JSON.parse(manifest.bytes);
    files.set(".codex-plugin/plugin.json", {
      bytes: Buffer.from(JSON.stringify({ name, version, description, keywords, skills: "./skills/" }, null, 2) + "\n"),
      executable: false,
    });
    const line =
      `In Codex, read [the Codex adapter](../../${CODEX_ADAPTER}) once per session before you follow this skill. ` +
      "It maps the Cursor names in pstack skills to the capabilities available in Codex.";
    applyWorkflowOverrides(files, CODEX_OVERRIDES);
    for (const path of walk(join(CODEX_OVERRIDES, "agents"))) {
      files.set(`docs/harness/codex-agents/${relative(join(CODEX_OVERRIDES, "agents"), path)}`, file(path));
    }
    files.set("skills/setup-pstack/scripts/setup-roles.py", file(join(CODEX_OVERRIDES, "scripts", "setup-roles.py")));
    for (const skill of skills) {
      const entry = files.get(`skills/${skill}/SKILL.md`);
      const text = entry.bytes.toString("utf8");
      const [frontmatter, fields] = text.match(/^---\n([\s\S]*?)\n---\n+/);
      const disable = /^disable-model-invocation: true[ \t]*$/;
      const metadata = fields.split("\n").filter((field) => !disable.test(field)).join("\n");
      if (metadata !== fields) {
        files.set(`skills/${skill}/agents/openai.yaml`, {
          bytes: Buffer.from("policy:\n  allow_implicit_invocation: false\n"),
          executable: false,
        });
      }
      entry.bytes = Buffer.from(`---\n${metadata}\n---\n\n${line}\n\n${text.slice(frontmatter.length)}`);
    }
  } else {
    files.set(ANTIGRAVITY_ADAPTER, file(ANTIGRAVITY_ADAPTER_SOURCE));
    const { name, version, description, author, homepage, repository, license, keywords } = JSON.parse(manifest.bytes);
    files.set("plugin.json", {
      bytes: Buffer.from(JSON.stringify({
        $schema: "https://antigravity.google/schemas/v1/plugin.json",
        name, displayName: "pstack", version, description, author, homepage, repository, license, keywords, skills: "./skills/",
      }, null, 2) + "\n"),
      executable: false,
    });
    files.set("README.md", {
      bytes: Buffer.from(`# pstack in Google Antigravity\n\nStart with \`/poteto-mode <task>\`. See [installation and host limits](${ANTIGRAVITY_ADAPTER}).\n`),
      executable: false,
    });
    applyWorkflowOverrides(files, ANTIGRAVITY_OVERRIDES);
    files.delete("skills/poteto-mode/scripts/worktree-audit.sh");
    files.set("agents/pstack-poteto-agent.md", file(join(ANTIGRAVITY_OVERRIDES, "agents", "pstack-poteto-agent.md")));
    files.set("agents/pstack-design-reviewer.md", file(join(ANTIGRAVITY_OVERRIDES, "agents", "pstack-design-reviewer.md")));
    const reviewer = file(join(PSTACK, "agents", "comment-sicko.md")).bytes.toString("utf8");
    const [frontmatter, reviewerMetadata] = reviewer.match(/^---\nname: comment-sicko\n([\s\S]*?)\n---\n/);
    files.set("agents/pstack-comment-sicko.md", {
      bytes: Buffer.from(`---\nname: pstack-comment-sicko\n${reviewerMetadata}\n` +
        'tools: [read_file]\nmainAgent: false\nsubagent: true\nmodel: inherit\ncommandExecutionPolicy: "off"\n---\n' +
        reviewer.slice(frontmatter.length)),
      executable: false,
    });
    for (const skill of skills) {
      const entry = files.get(`skills/${skill}/SKILL.md`);
      const line = `In Antigravity, read [the Antigravity adapter](../../${ANTIGRAVITY_ADAPTER}) once per session before following this skill.`;
      entry.bytes = Buffer.from(entry.bytes.toString("utf8")
        .replace(/^(---\n[\s\S]*?\n---)\n+/, `$1\n\n${line}\n\n`)
        .replace(/\n+$/, "\n"));
    }
  }
  files.set(DESIGN_PHASE, file(DESIGN_PHASE_SOURCE));
  const poteto = files.get("skills/poteto-mode/SKILL.md");
  const triggerHeading = "## Non-negotiables";
  const entrypoint = poteto.bytes.toString("utf8");
  if (entrypoint.split(triggerHeading).length !== 2) throw new Error("Cannot locate the poteto-mode design checkpoint");
  poteto.bytes = Buffer.from(entrypoint.replace(triggerHeading, [
    "## Design checkpoint",
    "",
    "Apply the routing rule in [Design phase](playbooks/design-phase.md) at task entry and whenever a nested step exposes a new material decision. Its limits take precedence over direct triggers and playbook instructions, including prototypes and delegation.",
    "",
    triggerHeading,
  ].join("\n")));
  for (const [path, entry] of files) {
    if (!path.endsWith(".md")) continue;
    const text = entry.bytes.toString("utf8").replace(LINK, (link, href) => {
      const target = resolve(path, href);
      if (!target || target.split("/")[0] === "..") return link;
      // The bundled upstream guides describe Cursor's rule-file setup, not the other hosts' setup.
      const upstreamSetup = tree !== CLAUDE && target === "skills/setup-pstack/SKILL.md" &&
        (path === "README.md" || path.startsWith(`${GUIDE}/`));
      if (has(files, target) && !upstreamSetup) return link;
      const kind = statSync(join(PSTACK, target)).isDirectory() ? "tree" : "blob";
      return `](${GITHUB}/${kind}/main/pstack/${target}${href.slice(href.search(/[#?]|$/))})`;
    });
    entry.bytes = Buffer.from(text);
  }
  return files;
}

// Each harness installs only its own tree. Relative links into pstack/ must still resolve.
const rendered = new Map([["README.md", { bytes: Buffer.from(README), executable: false }]]);
const dangling = [];
for (const tree of [CLAUDE, CODEX, ANTIGRAVITY]) {
  const files = render(tree);
  for (const [path, entry] of files) {
    rendered.set(`${tree}/${path}`, entry);
    if (!path.endsWith(".md")) continue;
    for (const [, href] of entry.bytes.toString("utf8").matchAll(LINK)) {
      const target = resolve(path, href);
      if (target && !has(files, target)) dangling.push(`harness/pstack/${tree}/${path} links to ${href}, which is not in the tree`);
    }
  }
}
for (const link of dangling) console.log(`FAIL ${link}`);
if (dangling.length > 0) process.exit(1);

if (process.argv.includes("--check")) {
  const onDisk = new Map(existsSync(OUT) ? walk(OUT).map((path) => [relative(OUT, path), file(path)]) : []);
  const drifted = [...new Set([...rendered.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [rendered.get(path), onDisk.get(path)];
    return !want || !have || !want.bytes.equals(have.bytes) || want.executable !== have.executable;
  });
  for (const path of drifted.slice(0, 20)) console.log(`harness/pstack/${path}`);
  if (drifted.length > 0) {
    console.log(`harness/pstack is out of date. Run \`${COMMAND}\` and commit the result.`);
    process.exit(1);
  }
  console.log("harness/pstack is up to date.");
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, { bytes, executable }] of rendered) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
    chmodSync(join(OUT, path), executable ? 0o755 : 0o644);
  }
  const wrapped = [...classes.values()].filter(({ wrap }) => wrap).length;
  console.log(`${skills.length} skills, ${wrapped} SKILL.md files with the adapter line`);
}
