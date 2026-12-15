#!/usr/bin/env node
// Track recurring patterns in <cwd>/_internal/lessons.md.  No model needed.
//   lessons.mjs add <id> "<pattern>" "<evidence>"                         new lesson, or bump the count of an existing id
//   lessons.mjs promote <id> <where>                                      mark promoted (steering/skill/script/AGENTS.md)
//   lessons.mjs list [ready]                                              all lessons, or only watching ones seen >= 3 times
//   lessons.mjs export-solution <id> [--dir <path>] [--area <area>] [--tags <t1,t2>]  export git-tracked solution doc
import fs from "node:fs"; import path from "node:path";
const cwd = process.cwd();
const file = path.join(cwd, "_internal", "lessons.md");
const HEAD = "# Lessons (recurring patterns)\n\nOne line per pattern: `- [id] pattern | evidence | seen: N (last date) | status`. Status is `watching` or `promoted→<where>`. A pattern seen 3 times is promoted to the cheapest durable form: script > skill > steering line > AGENTS.md (project nuance only). Maintained with `node ~/.agents/skills/riftspec-lifecycle/scripts/lessons.mjs`.\n\n";
const MAX_EV = 300;
const mergeEvidence = (prev, next) => {
  const clean = (next ?? "").trim();
  if (!clean) return prev;
  if (!prev) return clean.length > MAX_EV ? clean.slice(0, MAX_EV - 3) + "..." : clean;
  const parts = prev.split("; ").map((s) => s.trim()).filter(Boolean);
  if (parts.includes(clean)) return prev;
  parts.push(clean);
  while (parts.length > 1 && parts.join("; ").length > MAX_EV) parts.shift();
  const joined = parts.join("; ");
  return joined.length > MAX_EV ? joined.slice(0, MAX_EV - 3) + "..." : joined;
};
const read = () => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : HEAD);
const parse = (t) => t.split("\n").map((l) => { const m = l.match(/^- \[([^\]]+)\] (.*?) \| (.*?) \| seen: (\d+) \(([^)]*)\) \| (.*)$/); return m ? { id: m[1], pattern: m[2], evidence: m[3], n: +m[4], last: m[5], status: m[6] } : null; }).filter(Boolean);
const fmt = (e) => `- [${e.id}] ${e.pattern} | ${e.evidence} | seen: ${e.n} (${e.last}) | ${e.status}`;
const save = (t, es) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, t.split("\n").filter((l) => !l.startsWith("- [")).join("\n").replace(/\n*$/, "\n") + es.map(fmt).join("\n") + "\n"); };
const fmtYamlTag = (tag) => (/^[a-z0-9._-]+$/i.test(tag) ? tag : JSON.stringify(tag));
const argv = process.argv.slice(2);
const [cmd, id, a, b] = argv; const t = read(); const es = parse(t); const today = new Date().toISOString().slice(0, 10);
if (cmd === "add") { if (!id || !a) { console.error('usage: add <id> "<pattern>" "<evidence>"'); process.exit(2); } const e = es.find((x) => x.id === id);
  if (e) { e.n++; e.last = today; if (b) e.evidence = mergeEvidence(e.evidence, b); } else es.push({ id, pattern: a, evidence: mergeEvidence("", b), n: 1, last: today, status: "watching" });
  save(t, es); const x = es.find((y) => y.id === id); console.log(fmt(x)); if (x.n >= 3 && x.status === "watching") console.log("READY to promote: choose script > skill > steering line > AGENTS.md"); }
else if (cmd === "promote") { const e = es.find((x) => x.id === id); if (!e || !a) { console.error("usage: promote <id> <where>"); process.exit(2); } e.status = `promoted→${a}`; save(t, es); console.log(fmt(e)); }
else if (cmd === "list") { const r = id === "ready"; for (const e of es) if (!r || (e.n >= 3 && e.status === "watching")) console.log(fmt(e)); }
else if (cmd === "export-solution") {
  if (!id || id.startsWith("-")) { console.error("usage: export-solution <id> [--dir <path>] [--area <area>] [--tags <t1,t2>]"); process.exit(2); }
  let dirOpt = null; let areaOpt = "general"; let tagsOpt = "";
  for (let i = 2; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--dir") { if (i + 1 >= argv.length) { console.error("usage: export-solution <id> [--dir <path>] [--area <area>] [--tags <t1,t2>]"); process.exit(2); } dirOpt = argv[++i]; }
    else if (flag === "--area") { if (i + 1 >= argv.length) { console.error("usage: export-solution <id> [--dir <path>] [--area <area>] [--tags <t1,t2>]"); process.exit(2); } areaOpt = argv[++i]; }
    else if (flag === "--tags") { if (i + 1 >= argv.length) { console.error("usage: export-solution <id> [--dir <path>] [--area <area>] [--tags <t1,t2>]"); process.exit(2); } tagsOpt = argv[++i]; }
    else { console.error("usage: export-solution <id> [--dir <path>] [--area <area>] [--tags <t1,t2>]"); process.exit(2); }
  }
  const e = es.find((x) => x.id === id);
  if (!e) { console.error(`lesson not found: ${id}`); process.exit(1); }
  if (id.includes("/") || id.includes("\\") || id.includes("..")) { console.error(`invalid lesson id for filename: ${id}`); process.exit(1); }
  const root = path.resolve(cwd);
  const rootPrefix = root.endsWith(path.sep) ? root : root + path.sep;
  const targetDir = dirOpt ? path.resolve(root, dirOpt) : path.join(root, "docs", "solutions");
  if (targetDir !== root && !targetDir.startsWith(rootPrefix)) {
    console.error(`--dir must stay inside project root: ${dirOpt}`);
    process.exit(2);
  }
  const outPath = path.join(targetDir, `${id}.md`);
  const relPath = path.relative(cwd, outPath).split(path.sep).join("/");
  const tags = tagsOpt ? tagsOpt.split(",").map((s) => s.trim()).filter(Boolean) : [];
  const evParts = (e.evidence || "").split("; ").map((s) => s.trim()).filter(Boolean);
  const evLines = evParts.length > 0 ? evParts.map((item) => `- ${item}`).join("\n") : "- (no evidence recorded)";
  const md = [
    "---",
    `title: ${JSON.stringify(e.pattern)}`,
    `area: ${JSON.stringify(areaOpt)}`,
    `tags: [${tags.map(fmtYamlTag).join(", ")}]`,
    `date: ${today}`,
    `source_lesson: ${JSON.stringify(e.id)}`,
    "---",
    "",
    "## Pattern",
    "",
    e.pattern,
    "",
    "## Evidence",
    "",
    evLines,
    `- Sightings: ${e.n} (last seen: ${e.last})`,
    "",
    "## Prevention",
    "",
    `- Address the recurring pattern: ${e.pattern}`,
    "- Enforce via the cheapest durable check (script, skill, or project convention) so it does not recur.",
    "",
  ].join("\n");
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(outPath, md, "utf8");
  e.status = `promoted→${relPath}`;
  save(t, es);
  console.log(outPath);
}
else { console.error("usage: lessons.mjs add|promote|list|export-solution"); process.exit(2); }
