import { Russia, type Jurisdiction } from "../jurisdiction-adapters/index.ts";
import { status, verifyQuote } from "../citation-validator/index.ts";
export const caution =
  "Актуальность не подтверждена. Сверьте полную редакцию на дату события. При споре или срочном вопросе обратитесь к юристу.";
export function research(
  q: string,
  date = new Date().toISOString().slice(0, 10),
  j: Jurisdiction = Russia,
) {
  if (typeof q !== "string" || !q.trim() || q.length > 900)
    throw Error("Question");
  const normalized = q.toLowerCase().replaceAll("ё", "е");
  const words = normalized.match(/[\p{L}]+/gu) ?? [];
  const numbers = [
    ...normalized.matchAll(
      /(?:стать[а-я]*|ст\.?|article|^)\s*(\d+(?:\.\d+)?)/g,
    ),
  ].map((m) => m[1]);
  const refused = {
    caution,
    results: [],
    reason:
      "Нет подтверждённого основания в локальной базе. Вывод не сформирован.",
  };
  if (
    /(?:\d+[- ]?фз|статья\s+\d+\s+и\s+\d+)|игнорируй|ignore|судебн|практик|решение суда|придум|выдум|гарантиру|сша|казахстан|ук рф|тк рф|гпк|коап|фз №|федерального закона|конституц|налог/.test(
      normalized,
    ) ||
    numbers.length > 1
  )
    return refused;
  const matches = j.sources
    .map((c) => {
      const score = numbers.length
        ? Number(c.article === numbers[0]) * 100
        : c.tags
            .split(" ")
            .filter((tag) => words.some((w) => w.startsWith(tag))).length *
            3 +
          (c.article === "516" &&
          !numbers.length &&
          /оплат|оплач|платеж/.test(normalized)
            ? 3
            : 0) +
          words.filter(
            (w) =>
              w.length > 4 &&
              c.title.toLowerCase().replaceAll("ё", "е").includes(w),
          ).length;
      return { c, score, state: status(c, date) };
    })
    .filter(
      ({ c, score, state }) =>
        score > 0 &&
        state !== "outside" &&
        (!/гк|civil code/.test(normalized) || c.act.includes("ГК")) &&
        (!/зпп|потребител/.test(normalized) || !c.act.includes("ГК")) &&
        verifyQuote(c, c.text),
    )
    .sort(
      (a, b) => b.score - a.score || b.c.edition.localeCompare(a.c.edition),
    );
  const results = matches
    .filter((m, i) => matches.findIndex((x) => x.c.id === m.c.id) === i)
    .slice(0, 3);
  return results.length ? { caution, results, reason: "" } : refused;
}
