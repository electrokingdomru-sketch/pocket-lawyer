import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  defaults,
  demo,
  protocol,
  rules,
} from "../packages/contract-analyzer/index.ts";
import { docx, claim } from "../packages/document-builder/index.ts";
import { extract } from "../packages/document-builder/read.ts";
import { Russia, register } from "../packages/jurisdiction-adapters/index.ts";
import { status, validate } from "../packages/citation-validator/index.ts";
import { penalty } from "../packages/legal-calculators/index.ts";
import { redact } from "../packages/privacy-engine/index.ts";
import { zipSync, strToU8 } from "fflate";
const examples = [
  "Покупатель оплачивает через 90 дней",
  "Оплата после поступления средств",
  "Без аванса",
  "Поставка по первому требованию",
  "Штраф 1000 рублей",
  "Неустойка 0,6%",
  "Ответственность не ограничена",
  "Гарантия с ввода",
  "Приёмка не ограничена",
  "Возврат товара надлежащего качества",
  "Покупатель вправе отказаться",
  "Форс-мажор",
  "Суд по месту покупателя",
  "Цена в USD",
  "Импортное оборудование",
  "Цена не подлежит изменению",
];
rules.forEach(([key], i) =>
  test(key, () => {
    const text = "Документ\n1.2. " + examples[i],
      pages = [{ page: 5, text }];
    const f = analyze(pages).find((x) => x.key === key)!;
    assert.equal(f.quote, text.slice(f.start, f.end));
    assert.equal(f.page, 5);
    assert.equal(f.clause, "1.2");
    assert.equal(f.category, "negotiation");
    assert.equal(
      analyze(pages, { ...defaults, disabled: [key] }).some(
        (x) => x.key === key,
      ),
      false,
    );
  }),
);
test("selected only", () => {
  const [f] = analyze([{ page: null, text: demo }]);
  assert.match(protocol("demo", [f]), /90 календарных/);
  assert.doesNotMatch(protocol("demo", [f]), /0,5%/);
  assert.throws(() => protocol("demo", []));
});
test("DOCX escapes markup and round trips", async () =>
  assert.equal(
    (
      await extract(Buffer.from(docx("Договор <1>&\nОплата")), "docx")
    )[0].text.trim(),
    "Договор <1>&\nОплата",
  ));
test("macro, XML entities and input rejected", async () => {
  for (const x of [
    zipSync({
      "word/vbaProject.bin": strToU8("x"),
      "word/document.xml": strToU8("<w:t>test</w:t>"),
    }),
    zipSync({ "word/document.xml": strToU8("<!DOCTYPE a><a/>") }),
    new Uint8Array(0),
  ])
    await assert.rejects(extract(Buffer.from(x), "docx"));
  await assert.rejects(extract(Buffer.from([0xff]), "txt"));
  await assert.rejects(extract(Buffer.alloc(5000001), "txt"));
});
test("PII sample", () =>
  assert.equal(
    redact("a@example.com +7 (900) 000-00-00 1234 567890"),
    "[email] [телефон] [документ]",
  ));
test("integrity, date, duplicate and domain checks", () => {
  for (const c of Russia.sources) {
    assert.equal(validate(c, Russia.hosts), c);
    assert.throws(() => validate({ ...c, text: "fake" }, Russia.hosts));
    assert.throws(() => validate(c, []));
    assert.throws(() => status(c, "2024-02-31"));
  }
  assert.throws(() =>
    register({ ...Russia, sources: [...Russia.sources, ...Russia.sources] }),
  );
});
test("claim validates", () =>
  assert.throws(() => claim({ kind: "Претензия" })));
test("dates inclusive across leap day", () => {
  assert.deepEqual(penalty("100", "1", "2024-02-28", "2024-03-01"), {
    days: 3,
    rubles: "3,00",
  });
  assert.throws(() => penalty("100", "1", "2024-02-31", "2024-03-01"));
  assert.throws(() => penalty("100", "-1", "2024-02-28", "2024-03-01"));
});
