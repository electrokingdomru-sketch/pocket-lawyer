import { SaxesParser } from "saxes";
import { inflateRawSync } from "node:zlib";
import type { Page } from "../contract-analyzer/index.ts";
const decode = (b: Uint8Array) =>
  new TextDecoder("utf-8", { fatal: true }).decode(b);
function word(b: Buffer) {
  // Read only the main document. Never unpack filesystem paths or resolve relationships.
  const end = b.lastIndexOf(Buffer.from([80, 75, 5, 6]));
  if (end < 0 || end + 22 > b.length || b.readUInt32LE(0) !== 0x04034b50)
    throw Error("Zip");
  let off = b.readUInt32LE(end + 16),
    count = b.readUInt16LE(end + 10),
    body = "";
  if (count > 400) throw Error("Entries");
  for (let i = 0; i < count; i++) {
    if (b.readUInt32LE(off) !== 0x02014b50 || b.readUInt16LE(off + 8) & 1)
      throw Error("Archive");
    const n = b.readUInt16LE(off + 28),
      name = decode(b.subarray(off + 46, off + 46 + n));
    if (/vbaProject|embeddings\/|activeX|\.bin$|\.\./i.test(name))
      throw Error("Embedded");
    if (name === "word/document.xml") {
      const pos = b.readUInt32LE(off + 42),
        method = b.readUInt16LE(off + 10),
        len = b.readUInt32LE(off + 20),
        size = b.readUInt32LE(off + 24);
      if (
        body ||
        size > 4000000 ||
        b.readUInt32LE(pos) !== 0x04034b50 ||
        ![0, 8].includes(method)
      )
        throw Error("Entry");
      const start =
        pos + 30 + b.readUInt16LE(pos + 26) + b.readUInt16LE(pos + 28);
      const raw = b.subarray(start, start + len);
      const xml =
        method === 8 ? inflateRawSync(raw, { maxOutputLength: 4000000 }) : raw;
      if (xml.length !== size) throw Error("Size");
      body = decode(xml);
    }
    off += 46 + n + b.readUInt16LE(off + 30) + b.readUInt16LE(off + 32);
  }
  if (!body || /<!DOCTYPE|<!ENTITY|<w:(?:altChunk|del|ins)\b/i.test(body))
    throw Error("XML");
  let inText = false,
    s = "",
    depth = 0;
  const parser = new SaxesParser();
  parser.on("opentag", (tag) => {
    if (++depth > 80) throw Error("Depth");
    inText = tag.name === "w:t";
    if (tag.name === "w:br")
      s += tag.attributes["w:type"] === "page" ? "\f" : "\n";
    if (tag.name === "w:tab") s += "\t";
  });
  parser.on("text", (t) => {
    if (inText) s += t;
  });
  parser.on("closetag", (tag) => {
    depth--;
    inText = false;
    if (tag.name === "w:p") s += "\n";
  });
  parser.write(body).close();
  return s;
}
export async function extract(b: Buffer, type: string): Promise<Page[]> {
  if (!b.length || b.length > 5000000) throw Error("File");
  let pages: Page[] = [];
  if (type === "pdf" && b.subarray(0, 5).toString() === "%PDF-") {
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = getDocument({
      data: new Uint8Array(b),
      verbosity: 0,
      useSystemFonts: false,
      disableFontFace: true,
      stopAtErrors: true,
    });
    const pdf = await task.promise;
    try {
      if (pdf.numPages > 80) throw Error("Pages");
      for (let page = 1; page <= pdf.numPages; page++) {
        const p = await pdf.getPage(page),
          items = (await p.getTextContent()).items;
        let text = "",
          lastY: number | undefined;
        for (const item of items)
          if ("str" in item) {
            const y = item.transform[5];
            if (
              lastY !== undefined &&
              Math.abs(y - lastY) > 3 &&
              !text.endsWith("\n")
            )
              text += "\n";
            text += item.str + (item.hasEOL ? "\n" : "");
            lastY = y;
          }
        if (!text.trim()) throw Error("Missing text layer");
        pages.push({ page, text });
      }
    } finally {
      await task.destroy();
    }
  } else {
    const s = type === "docx" ? word(b) : type === "txt" ? decode(b) : "";
    if (!s.trim() || s.includes("\0") || s.startsWith("%PDF-"))
      throw Error("Text");
    pages = s
      .replaceAll("\r\n", "\n")
      .split("\f")
      .map((text, i, a) => ({ text, page: a.length > 1 ? i + 1 : null }));
  }
  if (
    pages.length > 80 ||
    pages.reduce((n, p) => n + p.text.length, 0) > 250000
  )
    throw Error("Length");
  return pages;
}
