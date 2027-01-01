import { parentPort, workerData } from "node:worker_threads";
import { extract } from "../packages/document-builder/read.ts";
try {
  parentPort?.postMessage(
    await extract(Buffer.from(workerData.bytes), workerData.type),
  );
} catch {
  parentPort?.postMessage(null);
}
