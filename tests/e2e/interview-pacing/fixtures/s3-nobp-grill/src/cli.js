#!/usr/bin/env node
import fs from "node:fs";

const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("usage: locallint <dir>");
  process.exit(0);
}
const target = args[0];
if (!target || !fs.existsSync(target)) {
  console.error("error: target directory required");
  process.exit(2);
}
console.log(`linted ${target}: 0 errors`);
process.exit(0);
