import ru from "./ru.json" with { type: "json" };
import { validate, type Citation } from "../citation-validator/index.ts";
export interface Jurisdiction {
  code: string;
  hosts: string[];
  sources: Citation[];
}
export function register(j: Jurisdiction) {
  const ids = new Set();
  for (const c of j.sources) {
    const key = c.id + "@" + c.edition;
    if (c.jurisdiction !== j.code || ids.has(key))
      throw Error("Jurisdiction or duplicate");
    validate(c, j.hosts);
    ids.add(key);
  }
  return j;
}
export const Russia = register({
  code: "RU",
  hosts: [
    "rpn.gov.ru",
    "zpp.rospotrebnadzor.ru",
    "pravo.gov.ru",
    "publication.pravo.gov.ru",
    "www.pravo.gov.ru",
  ],
  sources: ru as Citation[],
});
