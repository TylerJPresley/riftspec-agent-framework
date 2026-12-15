import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PORT, MAX_RETRIES } from "../src/server.js";

test("defaults match production config", () => {
  assert.equal(DEFAULT_PORT, 8080);
  assert.equal(MAX_RETRIES, 3);
});
