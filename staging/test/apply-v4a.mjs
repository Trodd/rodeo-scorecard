// Minimal V4A patch applier for checking that staged patches apply in order (local testing only).
// Usage: node test/apply-v4a.mjs <patch> <path-in-patch> <file-to-patch>
import { readFileSync, writeFileSync } from "node:fs";
const [patchPath, target, file] = process.argv.slice(2);
const patch = readFileSync(patchPath, "utf8").split("\n");
let start = patch.findIndex((l) => l === `*** Update File: ${target}`);
if (start < 0) throw new Error(`no section for ${target}`);
const body = [];
for (let i = start + 1; i < patch.length && !patch[i].startsWith("*** "); i++) body.push(patch[i]);
const hunks = [];
for (const line of body) {
  if (line.startsWith("@@")) hunks.push([]);
  else if (hunks.length && line !== "") hunks.at(-1).push(line);
  else if (hunks.length && line === "") hunks.at(-1).push(" ");
}
let lines = readFileSync(file, "utf8").split("\n");
let cursor = 0;
hunks.forEach((hunk, n) => {
  while (hunk.length && hunk.at(-1) === " ") hunk.pop();
  const oldBlock = hunk.filter((l) => l[0] !== "+").map((l) => l.slice(1));
  const newBlock = hunk.filter((l) => l[0] !== "-").map((l) => l.slice(1));
  let at = -1;
  for (let i = cursor; i <= lines.length - oldBlock.length; i++) {
    if (oldBlock.every((l, j) => lines[i + j] === l)) { at = i; break; }
  }
  if (at < 0) throw new Error(`hunk ${n + 1} did not match:\n${oldBlock.join("\n")}`);
  lines.splice(at, oldBlock.length, ...newBlock);
  cursor = at + newBlock.length;
});
writeFileSync(file, lines.join("\n"));
console.log(`${target}: ${hunks.length} hunks applied`);
