import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

test("missing target exits 2", () => {
  const r = spawnSync("node", ["src/cli.js"], { encoding: "utf8" });
  assert.equal(r.status, 2);
});
