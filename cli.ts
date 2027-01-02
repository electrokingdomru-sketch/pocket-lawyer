import fs from "node:fs";
import { reviewLocal, type LocalKind } from "./packages/model-adapters/index.ts";
import { research } from "./packages/legal-engine/index.ts";
import { analyze } from "./packages/contract-analyzer/index.ts";
import { extract } from "./packages/document-builder/read.ts";
import { redact } from "./packages/privacy-engine/index.ts";
// Only the new opt-in mode uses this bounded, regular-file-only reader.
// Recheck identity after open; reject a final symlink or special file before open,
// and use nonblocking/no-follow flags when the host supports them.
function readLocalDocument(path: string): Buffer {
  const maxBytes = 5_000_000;
  const before = fs.lstatSync(path);
  if (!before.isFile() || before.size > maxBytes) throw Error("Input must be a regular file up to 5 MB");
  const fd = fs.openSync(path, fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0) | (fs.constants.O_NOFOLLOW ?? 0));
  try {
    const opened = fs.fstatSync(fd);
    if (!opened.isFile() || opened.size > maxBytes || opened.dev !== before.dev || opened.ino !== before.ino)
      throw Error("Input must be an unchanged regular file up to 5 MB");
    const bytes = Buffer.alloc(maxBytes + 1);
    let used = 0;
    while (used < bytes.length) {
      const n = fs.readSync(fd, bytes, used, bytes.length - used, used);
      if (n === 0) break;
      used += n;
    }
    const after = fs.fstatSync(fd);
    if (used > maxBytes || after.size > maxBytes || after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || used !== opened.size)
      throw Error("Input exceeded 5 MB or changed while reading");
    return bytes.subarray(0, used);
  } finally { fs.closeSync(fd); }
}
const [command, arg, date] = process.argv.slice(2);
try {
  if (!arg) throw Error();
  if (command === "ask")
    console.log(JSON.stringify(research(arg, date), null, 2));
  else if (
    command === "review-local" &&
    process.argv.length === 7 &&
    ["ollama", "llama.cpp"].includes(process.argv[4]) &&
    process.argv[6] === "--allow-local-ai"
  ) {
    const pages = await extract(readLocalDocument(arg), arg.split(".").pop()!.toLowerCase());
    console.log(JSON.stringify(await reviewLocal(pages, {
      consent: true, kind: process.argv[4] as LocalKind, model: process.argv[5]
    }), null, 2));
  }
  else if (
    ["review", "redact"].includes(command) &&
    fs.statSync(arg).size <= 5000000
  ) {
    const pages = await extract(
      fs.readFileSync(arg),
      arg.split(".").pop()!.toLowerCase(),
    );
    console.log(
      command === "review"
        ? JSON.stringify(analyze(pages), null, 2)
        : redact(pages.map((p) => p.text).join("\n")),
    );
  } else throw Error();
} catch {
  if (command === "review-local") console.error("Local review refused: provide a regular, non-symlink file up to 5 MB, unchanged while reading, with explicit consent.");
  console.error(
    'Check input: review FILE | redact FILE | ask "QUESTION" [YYYY-MM-DD] | review-local FILE KIND MODEL --allow-local-ai',
  );
  process.exitCode = 1;
}
