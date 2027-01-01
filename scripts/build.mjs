import { build } from "esbuild";
import fs from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
fs.mkdirSync("dist", { recursive: true });
for (const f of ["index.html", "sw.js", "manifest.webmanifest", "icon.svg"])
  fs.copyFileSync("web/" + f, "dist/" + f);
for (const size of [192, 512]) {
  const c = createCanvas(size, size);
  const icon = await loadImage(fs.readFileSync("web/icon.svg"));
  c.getContext("2d").drawImage(icon, 0, 0, size, size);
  fs.writeFileSync("dist/icon" + size + ".png", c.toBuffer("image/png"));
}
await build({
  entryPoints: ["web/app.tsx"],
  bundle: true,
  minify: true,
  outfile: "dist/app.js",
  target: "es2022",
  define: { "process.env.NODE_ENV": '"production"' },
});
