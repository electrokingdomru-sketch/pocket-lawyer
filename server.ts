import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { Worker } from "node:worker_threads";
import { analyze, type Page } from "./packages/contract-analyzer/index.ts";
import { research } from "./packages/legal-engine/index.ts";
import { Russia } from "./packages/jurisdiction-adapters/index.ts";
const port = Number(process.env.PORT || 4173);
const host = "127.0.0.1:" + port;
const files: Record<string, string> = {
  "/": "text/html",
  "/app.js": "text/javascript",
  "/app.css": "text/css",
  "/icon.svg": "image/svg+xml",
  "/manifest.webmanifest": "application/manifest+json",
  "/sw.js": "text/javascript",
  "/icon192.png": "image/png",
  "/icon512.png": "image/png",
};
let active = 0,
  reset = 0,
  total = 0;
async function parse(bytes: Buffer, type: string) {
  if (active >= 2) throw Error("Busy");
  active++;
  try {
    return await new Promise<Page[]>((resolve, reject) => {
      const w = new Worker(new URL("./scripts/parser.ts", import.meta.url), {
        workerData: { bytes, type },
        resourceLimits: { maxOldGenerationSizeMb: 160, stackSizeMb: 4 },
        stdout: true,
        stderr: true,
      });
      const timer = setTimeout(() => {
        reject();
        void w.terminate();
      }, 12000);
      w.once("message", (v) => {
        if (v) resolve(v);
        else reject();
        void w.terminate();
      });
      w.once("error", () => reject());
      w.once("exit", () => {
        clearTimeout(timer);
        reject();
      });
    });
  } finally {
    active--;
  }
}
const server = createServer(
  { requestTimeout: 15000, headersTimeout: 10000 },
  async (req, res) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    const path = req.url || "";
    function send(code: number, data: unknown) {
      res.writeHead(code, {
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(JSON.stringify(data));
    }
    try {
      if (
        ![host, "localhost:" + port].includes(req.headers.host || "") ||
        (req.headers.origin &&
          req.headers.origin !== "http://" + req.headers.host) ||
        req.headers["sec-fetch-site"] === "cross-site"
      )
        return send(403, { error: "Local only" });
      if (req.method === "GET" && Object.hasOwn(files, path)) {
        const data = await readFile(
          "dist" + (path === "/" ? "/index.html" : path),
        );
        res.writeHead(200, { "Content-Type": files[path] });
        res.end(data);
        return;
      }
      if (Date.now() > reset) {
        total = 0;
        reset = Date.now() + 60000;
      }
      if (++total > 100) return send(429, { error: "Rate limit" });
      if (req.method === "GET" && path === "/api/sources")
        return send(200, Russia.sources);
      if (
        req.method !== "POST" ||
        ![
          "/api/analyze",
          "/api/research",
          "/api/file/pdf",
          "/api/file/txt",
          "/api/file/docx",
        ].includes(path)
      )
        return send(404, { error: "Unknown path" });
      const file = path.startsWith("/api/file/");
      if (
        req.headers["content-type"] !==
          (file ? "application/octet-stream" : "application/json") ||
        req.headers["x-pocket"] !== "1"
      )
        return send(415, { error: "Headers" });
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > (file ? 5000000 : 1100000))
          return send(413, { error: "Size" });
        chunks.push(chunk);
      }
      const bytes = Buffer.concat(chunks);
      if (file) {
        const pages = await parse(bytes, path.split("/").pop()!);
        return send(200, { pages });
      }
      const body = JSON.parse(bytes.toString());
      if (path === "/api/research")
        return send(200, research(body.q, body.date));
      return send(
        200,
        analyze([{ text: body.text, page: null }], body.profile),
      );
    } catch {
      send(400, { error: "Invalid input or unsupported document" });
    }
  },
);
server.maxConnections = 32;
server.listen(
  port,
  process.env.POCKET_CONTAINER === "1" ? "0.0.0.0" : "127.0.0.1",
  () => console.log("Pocket Lawyer http://" + host),
);
