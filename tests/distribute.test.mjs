// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const distScript = path.join(repoRoot, "scripts", "distribute.mjs");

function makeHome(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dist-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function runDist(home, extraArgs = []) {
  return spawnSync(
    process.execPath,
    [distScript, "--source", repoRoot, "--home", home, "--yes", ...extraArgs],
    { encoding: "utf8", env: { ...process.env, RIFTSPEC_BP_SOURCE: "/nonexistent" } }
  );
}

function runDistRaw(home, args = [], { fakeTty = false } = {}) {
  const nodeArgs = [];
  if (fakeTty) {
    nodeArgs.push("--import=data:text/javascript,process.stdin.isTTY=true;process.stdout.isTTY=true;");
  }
  nodeArgs.push(distScript, "--source", repoRoot, "--home", home, ...args);
  return spawnSync(process.execPath, nodeArgs, {
    encoding: "utf8",
    timeout: 5000,
    env: { ...process.env, RIFTSPEC_BP_SOURCE: "/nonexistent" },
  });
}

test("deploys to detected app folders (kiro, pi, claude, codex), rewrites skill paths per app, and skips undetected harnesses and agents-global", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".kiro"), { recursive: true });
  fs.mkdirSync(path.join(home, ".pi", "agent"), { recursive: true });
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  fs.mkdirSync(path.join(home, ".codex"), { recursive: true });

  // Simulate symlinked target subdirectory ~/.pi/agent/agents -> ~/.agents/agents
  fs.symlinkSync(path.join(home, ".agents", "agents"), path.join(home, ".pi", "agent", "agents"));

  // Pre-populate user content in ~/.pi/agent/AGENTS.md to verify non-destructive bottom block
  fs.writeFileSync(path.join(home, ".pi", "agent", "AGENTS.md"), "# User Custom Pi Rules\n\nKeep this header.\n");

  const r = runDist(home);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  // Kiro gets steering/riftspec.md (from templates/AGENTS.md) and the 8 compiled specialist agents/*.json with ~/.kiro/skills/... paths (enhancing default agent, no riftspec-director.json)
  assert.ok(fs.existsSync(path.join(home, ".kiro", ".riftspec-manifest.json")));
  assert.ok(fs.existsSync(path.join(home, ".kiro", "agents", "riftspec-architect.json")));
  assert.ok(!fs.existsSync(path.join(home, ".kiro", "agents", "riftspec-director.json")));
  assert.ok(fs.existsSync(path.join(home, ".kiro", "skills", "riftspec-lifecycle", "scripts", "verify-plan.mjs")));
  const kiroSteering = fs.readFileSync(path.join(home, ".kiro", "steering", "riftspec.md"), "utf8");
  assert.match(kiroSteering, /~\/\.kiro\/skills\/riftspec-lifecycle/);
  assert.doesNotMatch(kiroSteering, /~\/\.agents\/skills\//);

  // Pi gets real agents/ directory (8 specialists, no riftspec-director.md) and managed block at bottom of AGENTS.md
  assert.ok(!fs.lstatSync(path.join(home, ".pi", "agent", "agents")).isSymbolicLink(), "symlink should be replaced with real dir");
  assert.ok(fs.existsSync(path.join(home, ".pi", "agent", "agents", "riftspec-reviewer.md")));
  assert.ok(!fs.existsSync(path.join(home, ".pi", "agent", "agents", "riftspec-director.md")), "Pi enhances default agent; no riftspec-director.md");
  const piAgentsMd = fs.readFileSync(path.join(home, ".pi", "agent", "AGENTS.md"), "utf8");
  assert.match(piAgentsMd, /# User Custom Pi Rules/);
  assert.match(piAgentsMd, /<!-- RIFTSPEC:START -->/);
  assert.match(piAgentsMd, /~\/\.pi\/agent\/skills\/riftspec-lifecycle/);

  // Claude gets CLAUDE.md with ~/.claude/skills/... paths and 8 specialists with Claude tool names (no riftspec-director.md)
  const claudeMd = fs.readFileSync(path.join(home, ".claude", "CLAUDE.md"), "utf8");
  assert.match(claudeMd, /~\/\.claude\/skills\/riftspec-lifecycle/);
  assert.ok(!fs.existsSync(path.join(home, ".claude", "agents", "riftspec-director.md")));
  const claudeReviewer = fs.readFileSync(path.join(home, ".claude", "agents", "riftspec-reviewer.md"), "utf8");
  assert.match(claudeReviewer, /tools: Read, Grep, Glob, LS, Write, Edit, Bash/);

  // Codex is detected on disk and deployed by default; undetected gemini and opt-in agents-global are not
  assert.ok(fs.existsSync(path.join(home, ".codex", ".riftspec-manifest.json")), "detected codex should be deployed by default");
  assert.ok(!fs.existsSync(path.join(home, ".gemini")), "undetected gemini should not be created");
  assert.ok(!fs.existsSync(path.join(home, ".agents", ".riftspec-manifest.json")), "agents-global should not be deployed by default");
  assert.ok(fs.existsSync(path.join(home, ".agents", ".riftspec-targets.json")), "config file still lives in ~/.agents");
});

test("--add deploys to a custom directory, preserves existing AGENTS.md lines above block, and --remove cleanly strips only the block", (t) => {
  const home = makeHome(t);
  const customDir = path.join(home, ".config", "my-agent");
  fs.mkdirSync(customDir, { recursive: true });
  fs.writeFileSync(path.join(customDir, "AGENTS.md"), "# Custom Agent Project Rules\n\nRun npm test.\n");

  const r1 = runDist(home, ["--add", customDir]);
  assert.equal(r1.status, 0, r1.stdout + r1.stderr);
  const mfPath = path.join(customDir, ".riftspec-manifest.json");
  assert.ok(fs.existsSync(mfPath));
  const mf = JSON.parse(fs.readFileSync(mfPath, "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  assert.equal(mf.version, pkg.version);
  const deployedDoc = fs.readFileSync(path.join(customDir, "AGENTS.md"), "utf8");
  assert.match(deployedDoc, /# Custom Agent Project Rules/);
  assert.match(deployedDoc, /<!-- RIFTSPEC:START -->/);
  assert.match(deployedDoc, /~\/\.config\/my-agent\/skills\/riftspec-lifecycle/);

  const r2 = runDist(home, ["--remove", customDir]);
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  assert.ok(!fs.existsSync(mfPath), "manifest should be removed on uninstall");
  assert.ok(fs.existsSync(path.join(customDir, "AGENTS.md")), "existing AGENTS.md with user content should remain");
  const afterDoc = fs.readFileSync(path.join(customDir, "AGENTS.md"), "utf8");
  assert.match(afterDoc, /# Custom Agent Project Rules/);
  assert.doesNotMatch(afterDoc, /<!-- RIFTSPEC:START -->/, "managed Riftspec block should be stripped on uninstall");
});

test("--targets selects exact targets and uninstalls previously deployed targets omitted from the list", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  fs.mkdirSync(path.join(home, ".gemini"), { recursive: true });
  fs.mkdirSync(path.join(home, ".qwen"), { recursive: true });
  fs.writeFileSync(path.join(home, ".qwen", "settings.json"), JSON.stringify({ context: { fileName: "AGENTS.md" } }, null, 2) + "\n");
  fs.mkdirSync(path.join(home, ".codex"), { recursive: true });
  fs.writeFileSync(path.join(home, ".codex", "AGENTS.md"), "# User Codex Rules\n");

  const r1 = runDist(home, ["--targets", "claude,gemini,qwen,codex"]);
  assert.equal(r1.status, 0, r1.stdout + r1.stderr);
  assert.ok(fs.existsSync(path.join(home, ".gemini", "GEMINI.md")));
  assert.ok(fs.existsSync(path.join(home, ".qwen", "QWEN.md")));
  const qwenSettings = JSON.parse(fs.readFileSync(path.join(home, ".qwen", "settings.json"), "utf8"));
  assert.deepEqual(qwenSettings.context.fileName, ["QWEN.md", "AGENTS.md"]);
  assert.ok(fs.existsSync(path.join(home, ".codex", "AGENTS.md")));
  const codexAgents = fs.readFileSync(path.join(home, ".codex", "AGENTS.md"), "utf8");
  assert.match(codexAgents, /# User Codex Rules/);
  assert.match(codexAgents, /<!-- RIFTSPEC:START -->/);
  assert.match(codexAgents, /~\/\.codex\/skills\/riftspec-lifecycle/);
  const qwenMd = fs.readFileSync(path.join(home, ".qwen", "QWEN.md"), "utf8");
  assert.match(qwenMd, /~\/\.qwen\/skills\/riftspec-lifecycle/);
  assert.ok(fs.existsSync(path.join(home, ".qwen", "agents", "riftspec-reviewer.md")));
  const qwenReviewer = fs.readFileSync(path.join(home, ".qwen", "agents", "riftspec-reviewer.md"), "utf8");
  assert.match(qwenReviewer, /- read_file/);
  assert.match(qwenReviewer, /- grep_search/);
  assert.ok(!fs.existsSync(path.join(home, ".qwen", "agents", "riftspec-director.md")));

  // Now omit gemini, qwen, and codex -> should automatically uninstall them and restore Codex AGENTS.md
  const r2 = runDist(home, ["--targets", "claude"]);
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  assert.ok(!fs.existsSync(path.join(home, ".gemini", "GEMINI.md")));
  assert.ok(!fs.existsSync(path.join(home, ".gemini", ".riftspec-manifest.json")));
  assert.ok(!fs.existsSync(path.join(home, ".qwen", "QWEN.md")));
  assert.ok(!fs.existsSync(path.join(home, ".qwen", ".riftspec-manifest.json")));
  assert.ok(!fs.existsSync(path.join(home, ".codex", ".riftspec-manifest.json")));
  const restoredCodex = fs.readFileSync(path.join(home, ".codex", "AGENTS.md"), "utf8");
  assert.match(restoredCodex, /# User Codex Rules/);
  assert.doesNotMatch(restoredCodex, /<!-- RIFTSPEC:START -->/);
});

test("updates existing Riftspec deployment in place and prunes stale managed files", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".agents"), { recursive: true });
  fs.writeFileSync(
    path.join(home, ".agents", ".riftspec-targets.json"),
    JSON.stringify({ selected: ["kiro", "pi"], custom: [] }, null, 2) + "\n"
  );

  // Existing Kiro deployment with a stale riftspec-* file
  fs.mkdirSync(path.join(home, ".kiro", "steering"), { recursive: true });
  fs.mkdirSync(path.join(home, ".kiro", "agents"), { recursive: true });
  fs.mkdirSync(path.join(home, ".kiro", "hooks"), { recursive: true });
  fs.writeFileSync(path.join(home, ".kiro", "steering", "riftspec-obsolete.md"), "old\n");
  fs.writeFileSync(path.join(home, ".kiro", "agents", "riftspec-obsolete.json"), "{}\n");
  fs.writeFileSync(path.join(home, ".kiro", ".riftspec-manifest.json"), JSON.stringify({ version: "0.0.1", files: {} }));

  // Existing Pi deployment with an older managed block
  fs.mkdirSync(path.join(home, ".pi", "agent", "agents"), { recursive: true });
  fs.writeFileSync(
    path.join(home, ".pi", "agent", "AGENTS.md"),
    "# Custom Header\n\n<!-- RIFTSPEC:START -->\nOld block content\n<!-- RIFTSPEC:END -->\n"
  );
  fs.writeFileSync(path.join(home, ".pi", "agent", ".riftspec-manifest.json"), JSON.stringify({ version: "0.0.1", files: {} }));

  const r = runDist(home);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  // Kiro stale riftspec-* files pruned and current Riftspec files deployed
  assert.ok(!fs.existsSync(path.join(home, ".kiro", "steering", "riftspec-obsolete.md")));
  assert.ok(!fs.existsSync(path.join(home, ".kiro", "agents", "riftspec-obsolete.json")));
  assert.ok(fs.existsSync(path.join(home, ".kiro", "steering", "riftspec.md")));
  assert.ok(fs.existsSync(path.join(home, ".kiro", "agents", "riftspec-reviewer.json")));

  // Pi managed block replaced in-place while preserving custom header
  const piDoc = fs.readFileSync(path.join(home, ".pi", "agent", "AGENTS.md"), "utf8");
  assert.match(piDoc, /# Custom Header/);
  assert.match(piDoc, /<!-- RIFTSPEC:START -->/);
  assert.doesNotMatch(piDoc, /Old block content/);
});

test("preserves and merges extraTools from .riftspec-targets.json into deployed specialists across harnesses", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".agents"), { recursive: true });
  fs.mkdirSync(path.join(home, ".kiro"), { recursive: true });
  fs.mkdirSync(path.join(home, ".pi", "agent"), { recursive: true });
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  fs.mkdirSync(path.join(home, ".qwen"), { recursive: true });
  fs.writeFileSync(
    path.join(home, ".agents", ".riftspec-targets.json"),
    JSON.stringify(
      {
        selected: ["kiro", "pi", "claude", "qwen"],
        custom: [],
        extraTools: {
          "riftspec-compliance-reviewer": ["@org-policy-mcp"],
          "*": ["@shared-audit-mcp"],
        },
      },
      null,
      2
    ) + "\n"
  );

  const r1 = runDist(home);
  assert.equal(r1.status, 0, r1.stdout + r1.stderr);

  // Kiro JSON merges extraTools into tools array
  const kiroComp = JSON.parse(fs.readFileSync(path.join(home, ".kiro", "agents", "riftspec-compliance-reviewer.json"), "utf8"));
  assert.ok(kiroComp.tools.includes("@org-policy-mcp"));
  assert.ok(kiroComp.tools.includes("@shared-audit-mcp"));

  // Pi and Claude comma-separated tools merge extraTools
  const piComp = fs.readFileSync(path.join(home, ".pi", "agent", "agents", "riftspec-compliance-reviewer.md"), "utf8");
  assert.match(piComp, /^tools:.*@org-policy-mcp.*@shared-audit-mcp/m);
  const claudeComp = fs.readFileSync(path.join(home, ".claude", "agents", "riftspec-compliance-reviewer.md"), "utf8");
  assert.match(claudeComp, /^tools:.*@org-policy-mcp.*@shared-audit-mcp/m);

  // Qwen YAML list tools quotes @-prefixed scalars as valid YAML
  const qwenComp = fs.readFileSync(path.join(home, ".qwen", "agents", "riftspec-compliance-reviewer.md"), "utf8");
  assert.match(qwenComp, / {2}- "@org-policy-mcp"/);
  assert.match(qwenComp, / {2}- "@shared-audit-mcp"/);
  const fmMatch = qwenComp.match(/^---\n([\s\S]*?)\n---/);
  assert.ok(fmMatch, "Qwen agent should have valid YAML frontmatter fence");
  assert.doesNotMatch(fmMatch[1], /^ {2}- @/m, "YAML scalars starting with @ must be quoted");

  // Config preserves extraTools across runs and --check passes with 0 drift
  const saved = JSON.parse(fs.readFileSync(path.join(home, ".agents", ".riftspec-targets.json"), "utf8"));
  assert.deepEqual(saved.extraTools["riftspec-compliance-reviewer"], ["@org-policy-mcp"]);
  const r2 = runDist(home, ["--check"]);
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
});

test("deploys opencode, codex, and agents-global targets with native layouts and rewritten skill paths", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".config", "opencode"), { recursive: true });
  fs.mkdirSync(path.join(home, ".codex"), { recursive: true });
  fs.mkdirSync(path.join(home, ".agents"), { recursive: true });

  const r = runDist(home, ["--targets", "opencode,codex,agents-global"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  // opencode (~/.config/opencode): managed AGENTS.md, 8 compiled agents/*.md, skills/
  const ocRoot = path.join(home, ".config", "opencode");
  assert.ok(fs.existsSync(path.join(ocRoot, ".riftspec-manifest.json")));
  const ocAgentsMd = fs.readFileSync(path.join(ocRoot, "AGENTS.md"), "utf8");
  assert.match(ocAgentsMd, /<!-- RIFTSPEC:START -->/);
  assert.match(ocAgentsMd, /~\/\.config\/opencode\/skills\/riftspec-lifecycle/);
  assert.doesNotMatch(ocAgentsMd, /~\/\.agents\/skills\//);
  const ocAgents = fs.readdirSync(path.join(ocRoot, "agents")).filter((f) => f.endsWith(".md")).sort();
  assert.equal(ocAgents.length, 8);
  assert.ok(ocAgents.includes("riftspec-reviewer.md"));
  assert.ok(!ocAgents.includes("riftspec-director.md"));
  assert.ok(fs.existsSync(path.join(ocRoot, "skills", "riftspec-lifecycle", "scripts", "verify-plan.mjs")));

  // codex (~/.codex): managed AGENTS.md, skills/, no agents/ directory
  const codexRoot = path.join(home, ".codex");
  assert.ok(fs.existsSync(path.join(codexRoot, ".riftspec-manifest.json")));
  const codexAgentsMd = fs.readFileSync(path.join(codexRoot, "AGENTS.md"), "utf8");
  assert.match(codexAgentsMd, /<!-- RIFTSPEC:START -->/);
  assert.match(codexAgentsMd, /~\/\.codex\/skills\/riftspec-lifecycle/);
  assert.doesNotMatch(codexAgentsMd, /~\/\.agents\/skills\//);
  assert.ok(!fs.existsSync(path.join(codexRoot, "agents")));
  assert.ok(fs.existsSync(path.join(codexRoot, "skills", "riftspec-lifecycle", "scripts", "verify-plan.mjs")));

  // agents-global (~/.agents): steering/riftspec.md, 8 agents/*.md, skills/, hooks/
  const agRoot = path.join(home, ".agents");
  assert.ok(fs.existsSync(path.join(agRoot, ".riftspec-manifest.json")));
  const agSteering = fs.readFileSync(path.join(agRoot, "steering", "riftspec.md"), "utf8");
  assert.match(agSteering, /~\/\.agents\/skills\/riftspec-lifecycle/);
  const agAgents = fs.readdirSync(path.join(agRoot, "agents")).filter((f) => f.endsWith(".md")).sort();
  assert.equal(agAgents.length, 8);
  assert.ok(fs.existsSync(path.join(agRoot, "hooks", "riftspec-handoff-start.json")));
  assert.ok(fs.existsSync(path.join(agRoot, "hooks", "riftspec-guard-pretool.json")));
  assert.ok(fs.existsSync(path.join(agRoot, "skills", "riftspec-lifecycle", "scripts", "verify-plan.mjs")));

  const check = runDist(home, ["--check"]);
  assert.equal(check.status, 0, check.stdout + check.stderr);
});

test("--dry-run exits 0 and writes zero files to disk", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".kiro"), { recursive: true });
  fs.mkdirSync(path.join(home, ".codex"), { recursive: true });

  const r = runDist(home, ["--dry-run", "--targets", "kiro,codex,opencode"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /\[kiro\]/);
  assert.match(r.stdout, /\[codex\]/);
  assert.match(r.stdout, /\[opencode\]/);
  assert.match(r.stdout, /dry-run: no files written or deleted/);

  const chk = runDist(home, ["--check", "--targets", "kiro,codex,opencode"]);
  assert.equal(chk.status, 1, chk.stdout + chk.stderr);
  assert.match(chk.stdout, /\[opencode\]/);
  assert.match(chk.stdout, /check: \d+ file\(s\) out of sync/);

  assert.deepEqual(fs.readdirSync(path.join(home, ".kiro")), []);
  assert.deepEqual(fs.readdirSync(path.join(home, ".codex")), []);
  assert.ok(!fs.existsSync(path.join(home, ".config", "opencode")));
  assert.ok(!fs.existsSync(path.join(home, ".agents")));
});

test("deploys Kiro hooks into ~/.kiro/hooks/ and rewrites ~/.agents/skills/ to ~/.kiro/skills/ in riftspec-guard-pretool.json", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".kiro"), { recursive: true });

  const r = runDist(home, ["--targets", "kiro"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  const handoffPath = path.join(home, ".kiro", "hooks", "riftspec-handoff-start.json");
  const guardPath = path.join(home, ".kiro", "hooks", "riftspec-guard-pretool.json");
  assert.ok(fs.existsSync(handoffPath), "riftspec-handoff-start.json should be deployed");
  assert.ok(fs.existsSync(guardPath), "riftspec-guard-pretool.json should be deployed");

  const handoff = JSON.parse(fs.readFileSync(handoffPath, "utf8"));
  assert.equal(handoff.hooks[0].trigger, "SessionStart");
  assert.equal(
    handoff.hooks[0].action.command,
    "node ~/.kiro/skills/riftspec-lifecycle/scripts/hook-helper.mjs handoff"
  );

  const guardRaw = fs.readFileSync(guardPath, "utf8");
  assert.doesNotMatch(guardRaw, /~\/\.agents\/skills\//);
  const guard = JSON.parse(guardRaw);
  assert.equal(guard.hooks[0].trigger, "PreToolUse");
  assert.equal(
    guard.hooks[0].action.command,
    "node ~/.kiro/skills/riftspec-lifecycle/scripts/hook-helper.mjs guard"
  );
});

test("--help and -h print usage for all flags and exit 0 with zero writes in both non-TTY and TTY modes", (t) => {
  for (const helpFlag of ["--help", "-h"]) {
    for (const fakeTty of [false, true]) {
      const home = makeHome(t);
      fs.mkdirSync(path.join(home, ".kiro"), { recursive: true });
      fs.mkdirSync(path.join(home, ".claude"), { recursive: true });

      const r = runDistRaw(home, [helpFlag], { fakeTty });
      assert.equal(r.status, 0, `${helpFlag} (tty=${fakeTty}): ${r.stdout}${r.stderr}`);
      assert.match(r.stdout, /Usage:/i);
      for (const expectedFlag of ["--yes", "--check", "--dry-run", "--uninstall", "--add", "--help"]) {
        assert.match(r.stdout, new RegExp(expectedFlag), `${helpFlag} output should document ${expectedFlag}`);
      }

      // Zero filesystem writes
      assert.deepEqual(fs.readdirSync(path.join(home, ".kiro")), []);
      assert.deepEqual(fs.readdirSync(path.join(home, ".claude")), []);
      assert.ok(!fs.existsSync(path.join(home, ".agents")), `${helpFlag} must not create ~/.agents`);
    }
  }
});

test("first run auto-detects installed gemini, codex, qwen, and opencode harnesses (and ~/.pi parent dir) without saved config", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".gemini"), { recursive: true });
  fs.mkdirSync(path.join(home, ".codex"), { recursive: true });
  fs.mkdirSync(path.join(home, ".qwen"), { recursive: true });
  fs.mkdirSync(path.join(home, ".config", "opencode"), { recursive: true });
  fs.mkdirSync(path.join(home, ".pi"), { recursive: true });

  const r = runDist(home);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  assert.ok(fs.existsSync(path.join(home, ".gemini", ".riftspec-manifest.json")), "gemini should auto-select when ~/.gemini exists");
  assert.ok(fs.existsSync(path.join(home, ".codex", ".riftspec-manifest.json")), "codex should auto-select when ~/.codex exists");
  assert.ok(fs.existsSync(path.join(home, ".qwen", ".riftspec-manifest.json")), "qwen should auto-select when ~/.qwen exists");
  assert.ok(fs.existsSync(path.join(home, ".config", "opencode", ".riftspec-manifest.json")), "opencode should auto-select when ~/.config/opencode exists");
  assert.ok(fs.existsSync(path.join(home, ".pi", "agent", ".riftspec-manifest.json")), "pi should auto-select when ~/.pi parent dir exists");

  // Undetected targets and agents-global remain skipped
  assert.ok(!fs.existsSync(path.join(home, ".kiro")));
  assert.ok(!fs.existsSync(path.join(home, ".claude")));
  assert.ok(!fs.existsSync(path.join(home, ".agents", ".riftspec-manifest.json")));

  // --uninstall alias removes a deployed target cleanly
  const un = runDist(home, ["--uninstall", "codex"]);
  assert.equal(un.status, 0, un.stdout + un.stderr);
  assert.ok(!fs.existsSync(path.join(home, ".codex", ".riftspec-manifest.json")), "--uninstall should uninstall codex");
});

test("--dry-run without --yes runs non-interactively (even in TTY), previews detected harnesses, and writes zero files", (t) => {
  for (const fakeTty of [false, true]) {
    const home = makeHome(t);
    fs.mkdirSync(path.join(home, ".gemini"), { recursive: true });
    fs.mkdirSync(path.join(home, ".qwen"), { recursive: true });
    fs.mkdirSync(path.join(home, ".config", "opencode"), { recursive: true });

    const r = runDistRaw(home, ["--dry-run"], { fakeTty });
    assert.equal(r.status, 0, `dry-run (tty=${fakeTty}): ${r.stdout}${r.stderr}`);
    assert.match(r.stdout, /Active targets:.*qwen.*gemini.*opencode/);
    assert.match(r.stdout, /\[gemini\]/);
    assert.match(r.stdout, /\[qwen\]/);
    assert.match(r.stdout, /\[opencode\]/);
    assert.match(r.stdout, /dry-run: no files written or deleted/);
    assert.doesNotMatch(r.stdout, /Next step/);

    assert.deepEqual(fs.readdirSync(path.join(home, ".gemini")), []);
    assert.deepEqual(fs.readdirSync(path.join(home, ".qwen")), []);
    assert.deepEqual(fs.readdirSync(path.join(home, ".config", "opencode")), []);
    assert.ok(!fs.existsSync(path.join(home, ".agents")));
  }
});

test("post-install stdout prints concise next-step starter prompts alongside --check and --add hints", (t) => {
  const home = makeHome(t);
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });

  const r = runDist(home);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Next step — paste into your coding agent/);
  assert.match(r.stdout, /EXTRACT/);
  assert.match(r.stdout, /--check/);
  assert.match(r.stdout, /--add/);

  // Uninstalling all targets (0 active) should omit the next-step install prompt
  const un = runDist(home, ["--remove", "claude"]);
  assert.equal(un.status, 0, un.stdout + un.stderr);
  assert.doesNotMatch(un.stdout, /Next step — paste into your coding agent/);
});
