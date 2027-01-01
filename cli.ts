import fs from "node:fs";
import { research } from "./packages/legal-engine/index.ts";
import { analyze } from "./packages/contract-analyzer/index.ts";
import { extract } from "./packages/document-builder/read.ts";
import { redact } from "./packages/privacy-engine/index.ts";
const [command, arg, date] = process.argv.slice(2);
try {
  if (!arg) throw Error();
  if (command === "ask")
    console.log(JSON.stringify(research(arg, date), null, 2));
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
  console.error(
    'Check input: review FILE | redact FILE | ask "QUESTION" [YYYY-MM-DD]',
  );
  process.exitCode = 1;
}
