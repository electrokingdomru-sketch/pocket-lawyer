import fs from "node:fs";
import { Russia, register } from "../packages/jurisdiction-adapters/index.ts";
import { digest } from "../packages/citation-validator/index.ts";
const [file, transcript, flag] = process.argv.slice(2);
const row = JSON.parse(fs.readFileSync(file, "utf8"));
if (
  flag !== "--reviewed" ||
  !fs.readFileSync(transcript, "utf8").includes(row.text)
)
  throw Error("Manual review and exact excerpt required");
row.checksum = digest(row);
const { sources } = register({ ...Russia, sources: [...Russia.sources, row] });
const dst = "packages/jurisdiction-adapters/ru.json";
fs.writeFileSync(dst + ".new", JSON.stringify(sources, null, 2) + "\n", {
  flag: "wx",
});
fs.renameSync(dst + ".new", dst);
