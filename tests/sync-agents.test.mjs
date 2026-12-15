// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderKiroAgentJson, syncAgents } from "../scripts/sync-agents.mjs";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

test("real repository agents/{kiro,pi,claude,qwen,opencode} are in sync with agents/prompts", () => {
  assert.deepEqual(syncAgents(repoRoot, { check: true }), []);
});

test("syncAgents compiles app-specific tool names and flags drift in --check mode", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sync-agents-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const promptsDir = path.join(root, "agents", "prompts");
  fs.mkdirSync(promptsDir, { recursive: true });
  fs.writeFileSync(
    path.join(promptsDir, "riftspec-planner.md"),
    '---\nname: riftspec-planner\ndescription: "Planner"\ncolor: blue\ntools: read, grep, find, ls, write, edit\nprompt_mode: append\nexclude_extensions: pi-web-access\n---\nPlanner body.\n'
  );
  fs.writeFileSync(
    path.join(promptsDir, "riftspec-researcher.md"),
    '---\nname: riftspec-researcher\ndescription: "Researcher"\ncolor: teal\ntools: read, grep, find, ls, write, edit, bash\nprompt_mode: append\n---\nResearcher body.\n'
  );

  // Initial check fails because per-app files don't exist yet
  assert.ok(syncAgents(root, { check: true }).length > 0);

  // Generate per-app files
  assert.deepEqual(syncAgents(root, { check: false }), []);
  assert.deepEqual(syncAgents(root, { check: true }), []);

  // All 5 apps compile the same specialist roster with app-native tool names
  assert.ok(fs.existsSync(path.join(root, "agents", "kiro", "riftspec-planner.json")));
  assert.ok(fs.existsSync(path.join(root, "agents", "kiro", "riftspec-researcher.json")));
  for (const app of ["pi", "claude", "qwen", "opencode"]) {
    assert.ok(fs.existsSync(path.join(root, "agents", app, "riftspec-planner.md")));
    assert.ok(fs.existsSync(path.join(root, "agents", app, "riftspec-researcher.md")));
  }

  const qwenPlanner = fs.readFileSync(path.join(root, "agents", "qwen", "riftspec-planner.md"), "utf8");
  assert.match(qwenPlanner, /- read_file/);
  assert.match(qwenPlanner, /- grep_search/);
  assert.doesNotMatch(qwenPlanner, /run_shell_command/);

  const qwenResearcher = fs.readFileSync(path.join(root, "agents", "qwen", "riftspec-researcher.md"), "utf8");
  assert.match(qwenResearcher, /color: cyan/); // teal mapped to valid Qwen color cyan
  assert.match(qwenResearcher, /- web_fetch/);

  const claudeResearcher = fs.readFileSync(path.join(root, "agents", "claude", "riftspec-researcher.md"), "utf8");
  assert.match(claudeResearcher, /tools: Read, Grep, Glob, LS, Write, Edit, Bash, WebFetch, WebSearch/);

  const piPlanner = fs.readFileSync(path.join(root, "agents", "pi", "riftspec-planner.md"), "utf8");
  assert.match(piPlanner, /run_in_background: false/);
});

test("renderKiroAgentJson and syncAgents sync Kiro tools from prompt frontmatter (omitting shell for planner, keeping shell for implementer)", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sync-agents-kiro-tools-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  const promptsDir = path.join(root, "agents", "prompts");
  const kiroDir = path.join(root, "agents", "kiro");
  fs.mkdirSync(promptsDir, { recursive: true });
  fs.mkdirSync(kiroDir, { recursive: true });

  // Pre-existing Kiro planner JSON mistakenly has "shell" alongside model/resources/permissions
  const existingPlannerPath = path.join(kiroDir, "riftspec-planner.json");
  fs.writeFileSync(
    existingPlannerPath,
    JSON.stringify(
      {
        name: "riftspec-planner",
        description: "Old planner",
        prompt: "Old body",
        tools: ["read", "grep", "glob", "write", "shell"],
        resources: ["docs/**"],
        model: "auto",
      },
      null,
      2
    ) + "\n"
  );

  fs.writeFileSync(
    path.join(promptsDir, "riftspec-planner.md"),
    '---\nname: riftspec-planner\ndescription: "Planner"\ncolor: blue\ntools: read, grep, find, ls, write, edit\nprompt_mode: append\n---\nPlanner body.\n'
  );
  fs.writeFileSync(
    path.join(promptsDir, "riftspec-implementer.md"),
    '---\nname: riftspec-implementer\ndescription: "Implementer"\ncolor: green\ntools: read, grep, find, ls, write, edit, bash\nprompt_mode: append\n---\nImplementer body.\n'
  );

  // --check flags out-of-sync planner JSON because it still contains "shell"
  const drift = syncAgents(root, { check: true });
  assert.ok(drift.some((p) => p.includes("riftspec-planner.json")), `expected planner drift, got: ${drift}`);

  // Direct renderKiroAgentJson check
  const directPlanner = JSON.parse(
    renderKiroAgentJson(
      {
        name: "riftspec-planner",
        description: "Planner",
        tools: ["read", "grep", "find", "ls", "write", "edit"],
        prompt: "Planner body.",
      },
      existingPlannerPath
    )
  );
  assert.deepEqual(directPlanner.tools, ["read", "grep", "glob", "write"]);
  assert.ok(!directPlanner.tools.includes("shell"));
  assert.deepEqual(directPlanner.resources, ["docs/**"]);

  // Full syncAgents write + check
  assert.deepEqual(syncAgents(root, { check: false }), []);
  assert.deepEqual(syncAgents(root, { check: true }), []);

  const syncedPlanner = JSON.parse(fs.readFileSync(existingPlannerPath, "utf8"));
  assert.deepEqual(syncedPlanner.tools, ["read", "grep", "glob", "write"]);
  assert.ok(!syncedPlanner.tools.includes("shell"));

  const syncedImpl = JSON.parse(fs.readFileSync(path.join(kiroDir, "riftspec-implementer.json"), "utf8"));
  assert.deepEqual(syncedImpl.tools, ["read", "grep", "glob", "write", "shell"]);
  assert.ok(syncedImpl.tools.includes("shell"));
});
