// Runs Vitest on the given test files, from the repository root.
// On Windows, Vitest fails when the working directory has a lowercase
// drive letter, so the drive letter is upper-cased first.
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Usage: node scripts/run-tests.mjs <test file> [<test file> ...]");
  process.exit(1);
}

let root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
if (process.platform === "win32") {
  root = root.replace(/^[a-z]:/, (drive) => drive.toUpperCase());
}

const vitest = join(root, "node_modules", "vitest", "vitest.mjs");
const result = spawnSync(process.execPath, [vitest, "--run", ...files], {
  cwd: root,
  stdio: "inherit",
});

if (result.error) {
  console.error(`Could not start Vitest: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
