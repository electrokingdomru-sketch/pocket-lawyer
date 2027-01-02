import { test, expect } from "@playwright/test";
import { docx } from "../packages/document-builder/index.ts";
import { extract } from "../packages/document-builder/read.ts";
import fs from "node:fs";
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Анализ договора");
});
test("desktop review and Word round trip", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 980 });
  await expect(page.locator(".finding")).toHaveCount(7);
  await page.screenshot({ path: "docs/screenshots/review.png" });
  await page.getByText("В протокол", { exact: true }).click();
  await page.getByText(/Составить · 1/).click();
  await expect(page.locator("textarea")).toHaveValue(/90 календарных/);
  const download = page.waitForEvent("download", { timeout: 8000 });
  await page.getByText("DOCX", { exact: true }).click();
  const docs = await extract(
    fs.readFileSync(await (await download).path()),
    "docx",
  );
  expect(docs[0].text).toContain("30 календарных");
  // Inspect the print call before printing native PDF.
  await page.evaluate(() => {
    window.print = () => {
      (window as any).copy = document.querySelector("article")?.cloneNode(true);
      (window as any).printed = document.querySelector("article")?.textContent;
    };
  });
  await page.getByText("PDF", { exact: true }).click();
  expect(await page.evaluate(() => (window as any).printed)).toContain(
    "ПРОТОКОЛ",
  );
  await page.evaluate(() => document.body.append((window as any).copy));
  const printed = await extract(
    await page.pdf({ preferCSSPageSize: true }),
    "pdf",
  );
  expect(printed[0].text).toContain("ПРОТОКОЛ");
});
test("mobile theme and language", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "docs/screenshots/mobile.png" });
  await page.getByLabel("Theme").click();
  await page.getByText("EN", { exact: true }).click();
  await expect(page.locator("h1")).toHaveText("Contract review");
  for (let i = 0; i < 7; i++) {
    await page.getByLabel("Menu", { exact: true }).click();
    await page.locator("nav button").nth(i).click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  }
});
test("text DOCX PDF, page anchors, compare, delete and errors", async ({
  page,
}) => {
  const pdfPage = await page.context().newPage();
  await pdfPage.setContent(
    '<meta charset="utf-8"><p style="break-after:page">Условия поставки</p><p>3.2. Оплата через 85 дней.</p>',
  );
  const pdf = await pdfPage.pdf();
  await pdfPage.close();
  const input = page.locator("input[type=file]");
  await input.setInputFiles({
    name: "contract.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  });
  await expect(page.locator(".overview")).toContainText("contract.pdf");
  await expect(page.locator(".finding")).toContainText("стр. 2");
  await page.locator(".quote").click();
  await expect(page.locator("#hit")).toContainText("85");
  await input.setInputFiles([
    {
      name: "safe.docx",
      mimeType: "application/octet-stream",
      buffer: Buffer.from(docx("1.2. Аванс не предусмотрен.")),
    },
    {
      name: "new.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("<script>alert(1)</script>"),
    },
  ]);
  await expect(page.locator(".document")).toHaveCount(4);
  await page.getByText("new.txt").click();
  await page.getByText("Исходный текст").click();
  await expect(page.locator(".panel")).toContainText("<script>");
  await page.getByText("Сравнение").first().click();
  await page.locator("select").selectOption({ label: "safe.docx" });
  await page.getByText("Сравнить", { exact: true }).click();
  await expect(page.locator("pre")).toContainText("Аванс");
  await page.locator("nav button").nth(1).click();
  await page.getByLabel("Delete").last().click();
  await expect(page.locator(".document")).toHaveCount(3);
  await input.setInputFiles({
    name: "x.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("invalid"),
  });
  await expect(page.getByRole("alert")).toBeVisible();
});
test("playbook, research and refusal", async ({ page }) => {
  await page.getByText("Настроить правила").click();
  await page.locator("[name=days]").fill("100");
  await page.getByText("Применить").click();
  await expect(page.locator(".finding")).toHaveCount(6);
  await page.locator("nav button").nth(2).click();
  await page.getByText("Ст. 516 ГК РФ").click();
  await expect(page.locator(".source a")).toContainText("516");
  await page.getByLabel("Question").fill("Статья 99999");
  await page.getByText("Найти", { exact: true }).click();
  await expect(page.getByText(/Нет подтверждённого/)).toBeVisible();
  await page.getByText("Очистить историю").click();
  await expect(page.locator(".source")).toHaveCount(0);
});
test("consumer draft, penalty and redaction", async ({ page }) => {
  await page.locator("nav button").nth(3).click();
  await page.getByText("Далее", {exact:true}).click();
  await expect(page.getByText("Исправьте отмеченные поля.")).toBeVisible();
  for (const [k,v] of Object.entries({to:"Магазин",toContact:"Тестовый адрес",from:"Заявитель",fromContact:"test@example.invalid"}))
    await page.locator("[name="+k+"]").fill(v);
  await page.getByText("Далее", {exact:true}).click();
  for (const [k,v] of Object.entries({subject:"Чайник",facts:"Не греет",date:"2024-11-02"}))
    await page.locator("[name="+k+"]").fill(v);
  await page.getByLabel("Подтверждение сведений").selectOption("statement");
  await page.getByText("Далее", {exact:true}).click();
  await page.locator("[name=price]").fill("750");
  await page.locator("[name=request]").fill("Заменить");
  await page.getByText("Предпросмотр", {exact:true}).click();
  await expect(page.locator(".guided-preview")).toHaveValue(/Заменить/);
  await expect(page.getByText("DOCX", {exact:true})).toHaveCount(0);
  await page.getByRole("checkbox").check();
  await expect(page.getByText("DOCX", {exact:true})).toBeVisible();
  await page.getByText("Назад", {exact:true}).click();
  await page.locator("[name=request]").fill("Проверить");
  await page.getByText("Предпросмотр", {exact:true}).click();
  await expect(page.locator(".guided-preview")).toHaveValue(/Проверить/);
  await expect(page.getByText("DOCX", {exact:true})).toHaveCount(0);
  await page.locator("nav button").nth(6).click();
  for (const [k, v] of Object.entries({
    amount: "10000",
    rate: "0.1",
    start: "2026-01-01",
    end: "2026-01-05",
  }))
    await page.locator("[name=" + k + "]").fill(v);
  await page.getByText("Рассчитать", { exact: true }).click();
  await expect(page.getByText(/50,00 ₽/)).toBeVisible();
  await page.locator("nav button").nth(5).click();
  await page.locator("textarea").fill("a@example.org");
  await page.getByText("Скрыть данные").click();
  await expect(page.locator("textarea")).toHaveValue("[email]");
});
test("REST guards and headers", async ({ request }) => {
  const path = "/api/analyze",
    data = { text: "1. Оплата через 60 дней." },
    headers = { "X-Pocket": "1" };
  expect((await request.post(path, { data })).status()).toBe(415);
  expect(
    (
      await request.post(path, {
        headers: { ...headers, Origin: "https://example.org" },
        data,
      })
    ).status(),
  ).toBe(403);
  expect((await request.post(path, { headers, data: {} })).status()).toBe(400);
  const ok = await request.post(path, { headers, data });
  expect((await ok.json())[0].key).toBe("delay");
  expect(ok.headers()["cache-control"]).toBe("no-store");
  expect((await request.get("/.env")).status()).toBe(404);
});
