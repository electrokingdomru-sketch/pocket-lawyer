import { analyze } from "../packages/contract-analyzer/index.ts";
import { research } from "../packages/legal-engine/index.ts";
import { Russia } from "../packages/jurisdiction-adapters/index.ts";
import { verifyQuote } from "../packages/citation-validator/index.ts";
const text = "2.1. Оплата через 60 дней.";
for (const f of analyze([{ page: 1, text }])) {
  console.log(f.title, text.slice(f.start, f.end));
  if (!f.article) continue;
  const answer = research("ст. " + f.article, "2027-01-01", Russia);
  console.log(answer.caution);
  for (const { c } of answer.results) {
    if (verifyQuote(c, c.text))
      console.log(c.act, c.article, c.edition, c.text, c.url);
  }
}
