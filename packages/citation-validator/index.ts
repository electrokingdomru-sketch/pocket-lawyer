import { createHash } from "node:crypto";
export type Citation = {
  id: string;
  jurisdiction: string;
  article: string;
  act: string;
  edition: string;
  validFrom: string | null;
  validTo: string | null;
  checked: string;
  url: string;
  text: string;
  summary: string;
  title: string;
  tags: string;
  checksum: string;
};
export function digest(c: Omit<Citation, "checksum">) {
  return createHash("sha256")
    .update(
      JSON.stringify(
        Object.entries(c)
          .filter(([k]) => k !== "checksum")
          .sort(([a], [b]) => a.localeCompare(b, "en")),
      ),
    )
    .digest("hex");
}
export const iso = (s: string) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export function validate(c: Citation, hosts: string[]) {
  const u = new URL(c.url);
  if (
    !hosts.includes(u.hostname) ||
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.port ||
    !iso(c.checked) ||
    !iso(c.edition) ||
    c.checked < c.edition ||
    c.checked > new Date().toISOString().slice(0, 10) ||
    [c.validFrom, c.validTo].some((x) => x !== null && !iso(x)) ||
    (c.validTo && (!c.validFrom || c.validTo < c.validFrom)) ||
    ![
      "id",
      "jurisdiction",
      "article",
      "act",
      "text",
      "summary",
      "tags",
      "title",
    ].every(
      (k) =>
        typeof c[k as keyof Citation] === "string" &&
        c[k as keyof Citation]?.trim(),
    ) ||
    c.checksum !== digest(c)
  )
    throw Error("Invalid source");
  return c;
}
export function status(c: Citation, date: string) {
  if (!iso(date)) throw Error("Date");
  if (
    date < c.edition ||
    (c.validFrom && date < c.validFrom) ||
    (c.validTo && date > c.validTo)
  )
    return "outside";
  return !c.validFrom || date > c.checked ? "unknown" : "in-range";
}
export function verifyQuote(c: Citation, quote: string) {
  return (
    c.checksum === digest(c) &&
    quote.trim().length > 0 &&
    c.text.includes(quote)
  );
}
