import { runCalculator } from "./explicit.ts";

// Bounded command-line JSON only. No file reads, network, model or external rates.
try {
  const raw=process.argv[2];
  if(process.argv.length!==3||!raw||Buffer.byteLength(raw)>100_000) throw Error("Input size");
  console.log(JSON.stringify(runCalculator(JSON.parse(raw)),null,2));
} catch {
  console.error("Calculator refused: provide one valid JSON object with kind and input. See docs/CALCULATORS.md.");
  process.exitCode=1;
}
