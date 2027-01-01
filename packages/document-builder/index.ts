import { zipSync, strToU8 } from "fflate";
const xml = (s: string) =>
  strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s);
const safe = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export function docx(text: string) {
  const ns = "http://schemas.openxmlformats.org/";
  const paragraphs = text
    .split("\n")
    .map(
      (s, i) =>
        '<w:p><w:pPr><w:spacing w:after="120"/></w:pPr><w:r><w:rPr>' +
        (i ? "" : '<w:b/><w:color w:val="1F4199"/><w:sz w:val="30"/>') +
        '</w:rPr><w:t xml:space="preserve">' +
        safe(s) +
        "</w:t></w:r></w:p>",
    )
    .join("");
  return zipSync({
    "[Content_Types].xml": xml(
      '<Types xmlns="' +
        ns +
        'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": xml(
      '<Relationships xmlns="' +
        ns +
        'package/2006/relationships"><Relationship Id="rId1" Type="' +
        ns +
        'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": xml(
      '<w:document xmlns:w="' +
        ns +
        'wordprocessingml/2006/main"><w:body>' +
        paragraphs +
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:left="1400" w:right="1100" w:bottom="1200"/></w:sectPr></w:body></w:document>',
    ),
  });
}
export function claim(f: Record<string, string>) {
  const consumer = f.kind === "Претензия";
  for (const k of [
    "to",
    "from",
    "date",
    "subject",
    "facts",
    "request",
    ...(consumer ? ["price"] : []),
  ])
    if (!f[k]?.trim()) throw Error("Required");
  if (consumer && !/^\d{1,12}([.,]\d{1,2})?$/.test(f.price))
    throw Error("Price");
  return [
    f.kind.toUpperCase(),
    "Кому: " + f.to + "\nОт: " + f.from,
    "Дата события: " +
      f.date +
      "\n" +
      f.subject +
      (consumer ? "\nЦена товара: " + f.price + " руб." : ""),
    f.facts,
    consumer && f.complex
      ? "Особенности товара и основания требования: " + f.complex
      : "",
    "Прошу: " + f.request,
    "Приложения: " + (f.attach || "________________"),
    "Дата составления ______________    Подпись ______________",
  ]
    .filter(Boolean)
    .join("\n\n");
}
