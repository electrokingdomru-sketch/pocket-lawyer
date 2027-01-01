import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Scale,
  ShieldCheck,
  FolderOpen,
  FileSearch,
  MessageSquareText,
  ScrollText,
  Calculator,
  GitCompareArrows,
  EyeOff,
  Sun,
  Moon,
  Menu,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Upload,
  FileText,
  SlidersHorizontal,
  Check,
  Copy,
  Download,
  Printer,
  Trash2,
  ArrowUpRight,
  TriangleAlert,
  Info,
  BookOpen,
  LockKeyhole,
  Plus,
  ArrowRight,
  ClipboardList,
  X,
  Search,
  ArrowLeft,
  FileCheck2,
  PanelLeft,
  CheckCircle2,
  Highlighter,
  Settings2,
} from "lucide-react";
import {
  analyze,
  defaults,
  demo,
  protocol,
  rules,
  parts,
  type Finding,
  type Page,
} from "../packages/contract-analyzer/index.ts";
import { docx, claim } from "../packages/document-builder/index.ts";
import { redact } from "../packages/privacy-engine/index.ts";
import { penalty } from "../packages/legal-calculators/index.ts";
import type { Citation } from "../packages/citation-validator/index.ts";
import { diffLines } from "diff";
import "./app.css";
import {publicMode,localRequest} from "./public-client.ts";
let en = false;
const t = (ru: string, eng: string) => (en ? eng : ru);
const sample = {
  name: "Поставка оборудования № 24.txt",
  pages: [{ text: demo, page: null }],
  id: 0,
};

const textOf = (d: { pages: Page[] }) => d.pages.map((x) => x.text).join("\n");
const levels = () => [
  "",
  t("Низкий", "Low"),
  t("Средний", "Medium"),
  t("Высокий", "High"),
];
const titleEN = [
  "Long payment deferral",
  "Third-party payment trigger",
  "No advance",
  "Unclear delivery date",
  "Fixed fine",
  "High penalty",
  "Uncapped liability",
  "Warranty start",
  "No acceptance deadline",
  "Return of conforming goods",
  "Unilateral cancellation",
  "Force majeure",
  "Jurisdiction",
  "Foreign exchange",
  "Custom goods",
  "Repricing",
];
const loc = (f: Finding) =>
  [
    f.clause ? t("п. ", "§ ") + f.clause : "",
    f.page ? t("стр. ", "p. ") + f.page : "",
  ]
    .filter(Boolean)
    .join(" · ") || "#" + (f.start + 1);
function save(body: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(body);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Export({ value }: { value: string }) {
  const [copied, set] = state(false);
  return (
    <div className="actions">
      <button
        className="primary"
        onClick={() =>
          save(
            new Blob([new Uint8Array(docx(value))], {
              type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            }),
            "PocketLawyer.docx",
          )
        }
      >
        <Download />
        DOCX
      </button>
      <button
        onClick={() => {
          const print = document.createElement("article");
          print.textContent = value;
          document.body.append(print);
          window.print();
          print.remove();
        }}
      >
        <Printer />
        PDF
      </button>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            set(true);
            setTimeout(() => set(false), 1600);
          } catch {
            alert(t("Выделите текст вручную", "Select text manually"));
          }
        }}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? t("Готово", "Copied") : t("Копировать", "Copy")}
      </button>
    </div>
  );
}
function Draft({ initial }: { initial: string }) {
  const [v, set] = state(initial);
  return (
    <div className="panel">
      <Export value={v} />
      <textarea
        aria-label={t("Редактировать черновик", "Edit draft")}
        className="large"
        value={v}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  );
}
async function post(path: string, body: File | object) {
  if(publicMode) return localRequest(path,body);
  const file = body instanceof File;
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: {
      "X-Pocket": "1",
      "Content-Type": file ? "application/octet-stream" : "application/json",
    },
    body: body instanceof File ? body : JSON.stringify(body),
  });
  if (!res.ok) throw Error();
  return res.json();
}
function Source({ c }: { c: Citation }) {
  return (
    <div className="source">
      <a href={c.url} target="_blank" rel="noreferrer">
        {c.act} · ст. {c.article} <ArrowUpRight />
      </a>
      <p>{c.summary}</p>
      <blockquote>«{c.text}»</blockquote>
      <small>
        {t("РФ · Редакция", "RU · Edition")} {c.edition} ·{" "}
        {t("Сверка фрагмента", "Excerpt checked")} {c.checked}
      </small>
    </div>
  );
}
const warning = () =>
  t(
    "Актуальность норм не подтверждена. Проверьте редакцию на дату события. При споре или срочном вопросе обратитесь к юристу.",
    "Currency unverified. Check the law on the relevant date. Seek counsel for disputes or urgent matters.",
  );
type Chat = { q: string; date: string; results: { c: Citation }[] };
function Research({
  history,
  setHistory,
}: {
  history: Chat[];
  setHistory: (a: Chat[]) => void;
}) {
  const [q, set] = state(""),
    [date, when] = state(new Date().toISOString().slice(0, 10)),
    [error, fail] = state(false),
    [busy, wait] = state(false);
  async function ask(s: string) {
    wait(true);
    try {
      const { results } = await post("research", { q: s, date });
      setHistory([{ q: s, date, results }, ...history].slice(0, 30));
      set("");
      fail(false);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <section className="panel">
        <h2>
          {t(
            "Поиск по выдержкам из законов РФ",
            "Search Russian legal excerpts",
          )}
        </h2>
        <p>
          {t(
            "Архив выдержек по поставке и правам потребителей, не актуальная правовая база и не заключение юриста. Каждый вопрос рассматривается отдельно.",
            "Historical supply and consumer law excerpts, not current legal advice. Each query is independent.",
          )}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(q);
          }}
        >
          <label>
            {t("Дата события", "Event date")}
            <input
              required
              type="date"
              value={date}
              onChange={(e) => when(e.target.value)}
            />
          </label>
          <div className="actions">
            <input
              aria-label="Question"
              value={q}
              maxLength={900}
              required
              placeholder={t(
                "Как согласовать оплату поставки?",
                "What about payment?",
              )}
              onChange={(e) => set(e.target.value)}
            />
            <button className="primary" disabled={busy}>
              <Search />
              {t("Найти", "Search")}
            </button>
          </div>
        </form>
        <div className="actions">
          {["Ст. 516 ГК РФ", "Возврат денег за брак", "Приёмка товара"].map(
            (s) => (
              <button key={s} disabled={busy} onClick={() => ask(s)}>
                {s}
              </button>
            ),
          )}
        </div>
        {error && (
          <p role="alert">
            {t("Проверьте запрос и сервер", "Check query and server")}
          </p>
        )}
        <p className="note">{warning()}</p>
      </section>
      {history.length > 0 && (
        <button disabled={busy} onClick={() => setHistory([])}>
          <Trash2 />
          {t("Очистить историю", "Clear history")}
        </button>
      )}
      {history.map((h, i) => (
        <section className="panel" key={i}>
          <small>{h.date}</small>
          <h2>{h.q}</h2>
          {h.results.length ? (
            h.results.map(({ c }) => <Source key={c.id} c={c} />)
          ) : (
            <p>
              {t(
                "Нет подтверждённого основания в локальной базе. Вывод не сформирован.",
                "No verified support in this collection. No conclusion.",
              )}
            </p>
          )}
          {!!h.results.length && (
            <Export
              value={[
                h.q,
                h.date,
                warning(),
                ...h.results.map(({ c }) =>
                  [
                    c.act,
                    "ст. " + c.article,
                    c.summary,
                    "«" + c.text + "»",
                    c.url,
                    "Редакция " + c.edition + " · Сверка " + c.checked,
                  ].join("\n"),
                ),
              ].join("\n\n")}
            />
          )}
        </section>
      ))}
    </>
  );
}
function Builder() {
  const [kind, change] = state("Претензия"),
    [complex, toggle] = state(false),
    [out, set] = state(""),
    [err, fail] = state(false);
  const field = (key: string, ru: string, eng: string, type = "text") => (
    <label>
      {t(ru, eng)}
      {type === "area" ? (
        <textarea name={key} required maxLength={5000} />
      ) : (
        <input
          name={key}
          type={type}
          maxLength={250}
          required={key !== "attach"}
        />
      )}
    </label>
  );
  return (
    <>
      <form
        className="panel"
        onInput={() => set("")}
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const fields = Object.fromEntries(
              new FormData(e.currentTarget),
            ) as Record<string, string>;
            const result = claim({ ...fields, kind });
            set(result);
            fail(false);
          } catch {
            fail(true);
          }
        }}
      >
        <h2>{t("Подготовить черновик", "Prepare a Russian draft")}</h2>
        <label>
          {t("Вид документа", "Document type")}
          <select
            value={kind}
            onChange={(e) => {
              change(e.target.value);
              set("");
            }}
          >
            {["Претензия", "Жалоба", "Заявление", "Обращение"].map((k, i) => (
              <option key={k} value={k}>
                {t(
                  k,
                  ["Consumer claim", "Complaint", "Application", "Request"][i],
                )}
              </option>
            ))}
          </select>
        </label>
        <div className="pair">
          {field("to", "Получатель", "Recipient")}
          {field("from", "Отправитель и контакт", "Sender and contact")}
          {field("date", "Дата события", "Event date", "date")}
          {field(
            "subject",
            kind === "Претензия"
              ? "Товар и сведения о покупке"
              : "Предмет обращения",
            "Subject or purchase details",
          )}
        </div>
        {kind === "Претензия" && (
          <>
            {field("price", "Цена, ₽", "Price, RUB")}
            <label className="check">
              <input
                type="checkbox"
                checked={complex}
                onChange={(e) => toggle(e.target.checked)}
              />
              {t("Технически сложный товар", "Technically complex product")}
            </label>
            {complex &&
              field(
                "complex",
                "Укажите дату передачи и основания требования",
                "Delivery date and grounds",
              )}
          </>
        )}
        {field(
          "facts",
          "Обстоятельства и доказательства",
          "Facts and evidence",
          "area",
        )}
        {field("request", "Ваше требование", "Requested remedy")}
        {field(
          "attach",
          "Приложения (необязательно)",
          "Attachments (optional)",
        )}
        <p>{warning()}</p>
        {err && (
          <p role="alert">
            {t("Проверьте поля и цену", "Check fields and price")}
          </p>
        )}
        <button className="primary">
          <FileCheck2 />
          {t("Составить документ", "Create draft")}
        </button>
      </form>
      {out && <Draft initial={out} key={out} />}
    </>
  );
}
function CalculatorTool() {
  const [out, set] = state("");
  return (
    <form
      className="panel"
      onInput={() => set("")}
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
          string,
          string
        >;
        try {
          const r = penalty(f.amount, f.rate, f.start, f.end, f.cap);
          set(r.rubles + " ₽ · " + r.days + t(" дн.", " days"));
        } catch {
          set(
            t("Проверьте даты, сумму и ставку", "Check dates, amount and rate"),
          );
        }
      }}
    >
      <h2>{t("Договорная неустойка", "Contractual penalty")}</h2>
      <p>
        {t(
          "Укажите первый и последний день начисления включительно. Календарные дни, постоянная ставка, округление итоговой суммы до копейки.",
          "Inclusive calendar days. Fixed rate, final sum rounded half up to kopecks.",
        )}
      </p>
      <div className="pair">
        {["amount", "rate", "start", "end", "cap"].map((n, i) => (
          <label key={n}>
            {t(
              [
                "Задолженность, ₽",
                "В день, %",
                "Начало",
                "Конец",
                "Предел, ₽ (необязательно)",
              ][i],
              [
                "Principal, RUB",
                "Daily rate, %",
                "Start",
                "End",
                "Cap, RUB (optional)",
              ][i],
            )}
            <input
              name={n}
              type={[2, 3].includes(i) ? "date" : "text"}
              required={i !== 4}
            />
          </label>
        ))}
      </div>
      <p>
        {t(
          "Только арифметика. Срок, применимую редакцию договора, моратории и исключения определите отдельно.",
          "Arithmetic only. Confirm dates, contract edition, exclusions and moratoria separately.",
        )}
      </p>
      <button className="primary">{t("Рассчитать", "Calculate")}</button>
      <h2 aria-live="polite">{out}</h2>
    </form>
  );
}
function Privacy({ value }: { value: string }) {
  const [s, set] = state(value);
  return (
    <section className="panel">
      <p>
        {t(
          "Телефоны РФ, почта, некоторые ФИО и номера. Перепроверьте вручную. Исходный файл не меняется.",
          "Russian phones, email, some names and numbers. Verify manually. Source file is unchanged.",
        )}
      </p>
      <textarea
        aria-label="Text"
        value={s}
        onChange={(e) => set(e.target.value)}
      />
      <button className="primary" onClick={() => set(redact(s))}>
        <EyeOff />
        {t("Скрыть данные", "Redact")}
      </button>
      <Export value={s} />
    </section>
  );
}

type DocumentItem = { id: number; name: string; pages: Page[] };
function App() {
  const [lang, language] = state(false);
  en = lang;
  const [dark, theme] = state(false),
    [menu, drawer] = state(false),
    [tab, go] = state(0),
    [docs, store] = state<DocumentItem[]>([sample]),
    [id, select] = state(0);
  const [profile, setProfile] = state(defaults),
    [filter, level] = state(0),
    [open, expand] = state<number | null>(0),
    [selected, pick] = state<number[]>([]),
    [view, show] = state(""),
    [msg, tell] = state(""),
    [busy, wait] = state(false),
    [sources, load] = state<Citation[]>([]),
    [history, setHistory] = state<Chat[]>([]),
    [metric, metricSet] = state(0),
    [second, reference] = state(-1),
    [difference, compare] = state(""),
    [notes, note] = state<Record<string, string>>({});
  const file = useRef<HTMLInputElement>(null);
  const [paste,setPaste]=state("");
  useEffect(() => {
    (publicMode ? localRequest("sources",{}) : fetch("/api/sources").then((r) => r.json()))
      .then(load)
      .catch(() => load([]));
    navigator.serviceWorker?.register(publicMode ? "./sw.js" : "/sw.js").catch(() => {});
  }, []);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "ru";
    document.documentElement.className = dark ? "dark" : "";
  }, [lang, dark]);
  const d = docs.find((f) => f.id === id) ?? docs[0];
  const results = React.useMemo(
    () => docs.map((f) => analyze(f.pages, profile)),
    [docs, profile],
  );
  const items = results[docs.indexOf(d)] ?? [];
  const count = (i: number) => items.filter((f) => !i || f.level === i).length;
  const nav = [
    t("Анализ договора", "Contract review"),
    t("Документы", "Documents"),
    t("Правовой чат", "Legal search"),
    t("Конструктор", "Drafting"),
    t("Сравнение", "Compare"),
    t("Обезличивание", "Redaction"),
    t("Калькулятор", "Calculator"),
  ];
  const icons = [
    FileSearch,
    FolderOpen,
    MessageSquareText,
    ScrollText,
    GitCompareArrows,
    EyeOff,
    Calculator,
  ];
  const reset = () => {
    level(0);
    pick([]);
    expand(0);
    show("");
    compare("");
  };
  function jump(i: number) {
    go(i);
    drawer(false);
    show("");
    tell("");
    window.scrollTo(0, 0);
  }
  function choose(f: DocumentItem) {
    select(f.id);
    jump(0);
    reset();
  }
  async function upload(files: FileList | File[] | null) {
    if (!files?.length) return;
    wait(true);
    tell("");
    try {
      if (files.length + docs.length > 10) throw Error();
      const batch = [];
      for (const f of Array.from(files)) {
        const ext = f.name.split(".").pop()!.toLowerCase();
        if (!["docx", "pdf", "txt"].includes(ext) || f.size > 5000000)
          throw Error();
        const { pages } = await post("file/" + ext, f);
        analyze(pages, profile);
        batch.push({ pages, name: f.name, id: Date.now() + batch.length });
      }
      store([...docs, ...batch]);
      choose(batch[0]);
      if (batch.length > 1) jump(1);
    } catch {
      tell(
        t(
          publicMode ? "Публичная версия принимает TXT UTF-8 до 1 МБ или DOCX без правок до 5 МБ: до 250 000 знаков и 80 страниц, до 10 файлов. Для PDF скопируйте текст в TXT." : "Загрузка отменена. Проверьте текстовый слой PDF, структуру DOCX без правок или кодировку TXT (UTF-8). До 5 МБ и 80 страниц, всего 10 файлов.",
          publicMode ? "Use UTF-8 TXT ≤ 1 MB or DOCX without revisions ≤ 5 MB, up to 250,000 characters, 80 pages and 10 files. Export PDF as TXT first." : "Batch cancelled. Check text PDF, DOCX without revisions or UTF-8 TXT. Up to 5 MB, 80 pages and 10 files total.",
        ),
      );
    } finally {
      wait(false);
      if (file.current) file.current.value = "";
    }
  }
  const uploadButton = (
    <button
      disabled={busy}
      className="primary"
      onClick={() => file.current?.click()}
    >
      <Upload />
      {busy
        ? t("Чтение…", "Reading…")
        : t("Загрузить договор", "Upload contract")}
    </button>
  );
  const review = (f: Finding, i: number) => {
    const on = selected.includes(i),
      visible = open === i;
    const src = sources.find((c) => c.article === f.article);
    return (
      <section className={"finding panel l" + f.level} key={i}>
        <button
          className="row flat"
          aria-expanded={visible}
          onClick={() => expand(visible ? null : i)}
        >
          <span className="number">{String(i + 1).padStart(2, "0")}</span>
          <span className="grow">
            {t(
              f.title,
              titleEN[rules.findIndex((r) => r[0] === f.key)] ??
                "Conflicting payment terms",
            )}
            <small>
              {loc(f)} {on ? " · ✓" : ""}
            </small>
          </span>
          <span className="tag">
            <i />
            {levels()[f.level]}
          </span>
          {visible ? <ChevronUp /> : <ChevronDown />}
        </button>
        {visible && (
          <div className="detail">
            <button
              className="quote"
              onClick={() => {
                show("source");
                setTimeout(
                  () =>
                    document
                      .getElementById("hit")
                      ?.scrollIntoView({ block: "center" }),
                  10,
                );
              }}
            >
              {f.quote}
              <ArrowUpRight />
            </button>
            <p>{f.why}</p>
            <div className="proposal">
              <strong>
                <Highlighter />
                {t("Предлагаемая редакция", "Proposed wording")}
              </strong>
              {f.draft}
            </div>
            <div className="actions">
              <button
                className={on ? "added" : "outline"}
                onClick={() =>
                  pick(on ? selected.filter((x) => x !== i) : [...selected, i])
                }
              >
                {on ? <Check /> : <Plus />}
                {on ? t("В протоколе", "Included") : t("В протокол", "Include")}
              </button>
              {src && (
                <a target="_blank" rel="noreferrer" href={src.url}>
                  {t("Ст.", "Art.")} {src.article} {t("ГК РФ", "Civil Code")} ·{" "}
                  {src.edition}
                  <ArrowUpRight />
                </a>
              )}
            </div>
            <details>
              <summary>{t("Заметка к пункту", "Clause note")}</summary>
              <textarea
                aria-label="Note"
                value={notes[d.id + "-" + f.key + f.start] || ""}
                onChange={(e) =>
                  note({
                    ...notes,
                    [d.id + "-" + f.key + f.start]: e.target.value,
                  })
                }
              />
            </details>
          </div>
        )}
      </section>
    );
  };
  const curr = open === null ? undefined : items[open];
  const settings = (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const profile = {
          rate: Number(data.get("rate")),
          days: Number(data.get("days")),
          disabled: rules.map((r) => r[0]).filter((k) => !data.has(k)),
        };
        try {
          docs.forEach((f) => analyze(f.pages, profile));
          if (busy) return;
          setProfile(profile);
          reset();
          tell("");
        } catch {
          tell(
            t(
              "Слишком много совпадений или неверный порог",
              "Too many matches or invalid threshold",
            ),
          );
        }
      }}
    >
      <h2>{t("Правила поставщика", "Supplier playbook")}</h2>
      <div className="pair">
        <label>
          {t("Отсрочка свыше, дней", "Deferral over, days")}
          <input
            required
            type="number"
            min="1"
            max="365"
            name="days"
            defaultValue={profile.days}
          />
        </label>
        <label>
          {t("Неустойка свыше, %", "Penalty above, %")}
          <input
            required
            type="number"
            min=".001"
            max="10"
            step=".001"
            name="rate"
            defaultValue={profile.rate}
          />
        </label>
      </div>
      <div className="pair">
        {rules.map(([k, label], i) => (
          <label key={k} className="check">
            <input
              type="checkbox"
              name={k}
              defaultChecked={!profile.disabled.includes(k)}
            />
            {t(label, titleEN[i])}
          </label>
        ))}
      </div>
      <p>
        {t(
          "Изменение правил сбросит выбор пунктов для протокола.",
          "Changing rules resets the current selection.",
        )}
      </p>
      <button className="primary">{t("Применить", "Apply")}</button>
    </form>
  );
  return (
    <div className={"layout " + (menu ? "menu" : "")}>
      <input
        type="file"
        hidden
        multiple
        ref={file}
        accept={publicMode ? ".txt,.docx" : ".pdf,.docx,.txt"}
        onChange={(e) => upload(e.target.files)}
      />
      {menu && (
        <button
          aria-label="Close"
          className="shade"
          onClick={() => drawer(false)}
        />
      )}
      <aside>
        <div className="brand">
          <img src={publicMode ? "./icon.svg" : "/icon.svg"} alt="" />
          Pocket Lawyer
        </div>
        <nav>
          {nav.map((s, i) => {
            const Icon = icons[i];
            return (
              <React.Fragment key={i}>
                {[0, 4].includes(i) && (
                  <small>
                    {i
                      ? t("Инструменты", "Tools")
                      : t("Рабочее пространство", "Workspace")}
                  </small>
                )}
                <button
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => jump(i)}
                >
                  <Icon />
                  {s}
                  {i === 1 && <b>{docs.length}</b>}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <div className="local">
          <ShieldCheck />
          <strong>{t("Приватный режим", "Private mode")}</strong>
          <p>
            {t(
              "Файлы остаются на этом устройстве. История хранится до перезагрузки вкладки.",
              "Files stay on this device. History lasts until reload.",
            )}
          </p>
        </div>
        <div className="version">
          Pocket Lawyer <span>0.1 RC</span>
        </div>
      </aside>
      <main>
        <header>
          <button
            aria-label="Menu"
            className="mobile flat"
            onClick={() => drawer(true)}
          >
            <Menu />
          </button>
          <span className="crumb">
            <PanelLeft />
            {t("Моё дело", "My case")}
            <ChevronRight />
          </span>
          <strong>{nav[tab]}</strong>
          <span className="grow" />
          <span className="online">
            <i />
            {t("Локально", "Local")}
          </span>
          <button className="flat" onClick={() => language(!lang)}>
            {lang ? "RU" : "EN"}
          </button>
          <button
            className="flat"
            aria-label="Theme"
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
        <div className="container">
          <div className="heading">
            <div>
              <h1>{nav[tab]}</h1>
              <p>
                {
                  [
                    t(
                      "Поставка оборудования · На стороне поставщика",
                      "Equipment supply · Supplier perspective",
                    ),
                    t(
                      "Текущее дело · до 10 документов",
                      "Current case · up to 10 documents",
                    ),
                    t(
                      "Справочная информация · Российская Федерация",
                      "Legal information · Russian Federation",
                    ),
                    t("Документ на русском языке", "Russian-language document"),
                    t(
                      "Построчная проверка редакций",
                      "Line-by-line comparison",
                    ),
                    t("Локальная обработка", "Local processing"),
                    t("Расчёт по условиям договора", "Based on contract terms"),
                  ][tab]
                }
              </p>
            </div>
            {[0, 1, 4].includes(tab) && uploadButton}
          </div>
          {publicMode && <details className="public-info"><summary>{t("Публичная бета · Документы остаются на устройстве", "Public beta · Documents stay on your device")}</summary><p>{t("Анализ по правилам, не консультация юриста. База выдержек историческая. Тексты и вопросы не передаются серверу или Telegram. Хостинг видит загрузку страницы и IP. Перезагрузка удалит дело из вкладки, но не удалит скачанные файлы.", "Rule-based review, not legal advice. Sources are historical. Documents and queries are not sent to the server or Telegram. Hosting sees page loads and IP. Reload clears this tab, not downloaded files.")}</p><p>{t("iPhone: откройте в Safari → Поделиться → На экран «Домой». Android: в меню Chrome выберите установку, если она доступна. В Telegram экспорт и печать могут отличаться: для сохранения откройте сайт в Safari или Chrome.", "iPhone: open in Safari → Share → Add to Home Screen. Android: use Chrome’s Install option if available. If export or printing is unavailable in Telegram, open the site in Safari or Chrome.")}</p></details>}
          {publicMode && [0,1].includes(tab) && <details className="public-info"><summary>{t("Вставить текст договора", "Paste contract text")}</summary><textarea value={paste} maxLength={250000} onChange={e=>setPaste(e.target.value)} aria-label={t("Текст договора", "Contract text")}/><button disabled={busy||!paste.trim()} onClick={()=>{const val=paste;setPaste("");void upload([new File([val], t("Вставленный договор.txt","Pasted contract.txt"),{type:"text/plain"})])}}>{t("Разобрать текст", "Review text")}</button><p>{t("Также можно открыть TXT или DOCX без правок. Из PDF скопируйте текст; сканы требуют отдельного распознавания.", "Also accepts TXT or DOCX without revisions. For PDF paste the text; scans require separate OCR.")}</p></details>}
          {msg && <p role="alert">{msg}</p>}
          {en && (
            <p>
              Russian documents only. Legal excerpts and draft wording remain in
              Russian.
            </p>
          )}
          {tab === 0 && d && (
            <>
              {view && (
                <button className="back" onClick={() => show("")}>
                  <ArrowLeft />
                  {t("К результатам", "Results")}
                </button>
              )}
              {view === "settings" ? (
                settings
              ) : view === "source" ? (
                <div className="panel">
                  <h2>{d.name}</h2>
                  {parts(d.pages).map((l, i) => (
                    <p
                      key={i}
                      id={
                        curr && l.start === curr.start && l.page === curr.page
                          ? "hit"
                          : undefined
                      }
                    >
                      {l.page && <small>p. {l.page} </small>}
                      {l.quote}
                    </p>
                  ))}
                </div>
              ) : view === "protocol" ? (
                <Draft
                  initial={protocol(
                    d.name,
                    items.filter((_, i) => selected.includes(i)),
                  )}
                />
              ) : (
                <>
                  <section className="panel overview">
                    <div className="row">
                      <span className="file">
                        <FileText />
                      </span>
                      <div className="grow">
                        <h2>{d.name}</h2>
                        <small>
                          {d.id === 0
                            ? t("Демо-документ", "Demo document")
                            : d.name.split(".").pop()?.toUpperCase()}{" "}
                          · {parts(d.pages).length} {t("фрагм.", "fragments")} ·{" "}
                          {rules.length - profile.disabled.length}{" "}
                          {t("правил", "rules")}
                        </small>
                      </div>
                      <button
                        className="plain"
                        onClick={() => {
                          expand(null);
                          show("source");
                        }}
                      >
                        <BookOpen />
                        {t("Исходный текст", "Source text")}
                      </button>
                    </div>
                    <div className="chart">
                      {[3, 2, 1].map((i) => (
                        <React.Fragment key={i}>
                          {Array.from({ length: count(i) }, (_, j) => (
                            <span key={j} className={"l" + i} />
                          ))}
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="legend">
                      {[3, 2, 1].map((i) => (
                        <button
                          key={i}
                          aria-pressed={filter === i}
                          className={"flat l" + i}
                          onClick={() => level(filter === i ? 0 : i)}
                        >
                          <i />
                          {levels()[i]}
                          <b>{count(i)}</b>
                        </button>
                      ))}
                      <small>
                        {t("Приоритет переговоров", "Negotiation priority")}
                      </small>
                    </div>
                  </section>
                  <div className="grid">
                    <div>
                      {selected.length > 0 && (
                        <button
                          className="mobile create primary"
                          onClick={() => {
                            show("protocol");
                            window.scrollTo(0, 0);
                          }}
                        >
                          {t("Составить протокол", "Create draft")} ·{" "}
                          {selected.length}
                          <ArrowRight />
                        </button>
                      )}
                      <div className="row sub">
                        <h2>
                          {t("Найденные риски", "Risk findings")}{" "}
                          <em>{items.length}</em>
                        </h2>
                        <span className="grow" />
                        <select
                          aria-label="Severity"
                          value={filter}
                          onChange={(e) => level(+e.target.value)}
                        >
                          {[
                            t("Все уровни", "All levels"),
                            ...levels().slice(1),
                          ].map((s, i) => (
                            <option value={i} key={i}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      {items.map((f, i) =>
                        filter && f.level !== filter ? null : review(f, i),
                      )}
                      {!count(filter) && (
                        <p className="panel">
                          {t(
                            "Нет совпадений. Это не подтверждает отсутствие рисков. Проверьте полноту условий вручную.",
                            "No matches. Review manually for missing terms and risks.",
                          )}
                        </p>
                      )}
                    </div>
                    <div className="right">
                      <section className="panel">
                        <div className="row">
                          <ClipboardList />
                          <h3>
                            {t("Протокол разногласий", "Negotiation draft")}
                          </h3>
                        </div>
                        <p>
                          {t(
                            "Выберите правки, которые хотите предложить покупателю.",
                            "Select revisions to propose to the buyer.",
                          )}
                        </p>
                        <button
                          className="primary"
                          disabled={!selected.length}
                          onClick={() => {
                            show("protocol");
                            window.scrollTo(0, 0);
                          }}
                        >
                          {t("Составить", "Create")} · {selected.length}
                          <ArrowRight />
                        </button>
                      </section>
                      <section className="panel">
                        <div className="row">
                          <SlidersHorizontal />
                          <h3>{t("Параметры проверки", "Playbook")}</h3>
                        </div>
                        <dl>
                          <dt>{t("Отсрочка", "Deferral")}</dt>
                          <dd>
                            {profile.days} {t("дн.", "days")}
                          </dd>
                          <dt>{t("Неустойка", "Penalty")}</dt>
                          <dd>{profile.rate}%</dd>
                          <dt>{t("Активных правил", "Active rules")}</dt>
                          <dd>{16 - profile.disabled.length} / 16</dd>
                        </dl>
                        <button
                          onClick={() => {
                            show("settings");
                            window.scrollTo(0, 0);
                          }}
                        >
                          <Settings2 />
                          {t("Настроить правила", "Edit rules")}
                        </button>
                      </section>
                      <div className="disclaimer">
                        <Info />
                        {t(
                          "Оценка для переговоров. Замечания не означают, что условия незаконны.",
                          "Negotiation signals do not determine legality.",
                        )}{" "}
                        {warning()}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
          {[0, 4, 5].includes(tab) && !d && (
            <button onClick={() => jump(1)}>
              {t("Открыть документы", "Open documents")}
            </button>
          )}

          {tab === 1 && (
            <section className="panel">
              <div className="actions">
                <h2>{t("Документы дела", "Case files")}</h2>
                <select
                  aria-label="Metric"
                  value={metric}
                  onChange={(e) => metricSet(+e.target.value)}
                >
                  {[t("Все риски", "All risks"), ...levels().slice(1)].map(
                    (s, i) => (
                      <option key={i} value={i}>
                        {s}
                      </option>
                    ),
                  )}
                </select>
              </div>
              {docs.map((doc, i) => (
                <div className="row document" key={doc.id}>
                  <button className="flat grow" onClick={() => choose(doc)}>
                    {doc.name}
                  </button>
                  <b>
                    {
                      results[i].filter((f) => !metric || metric === f.level)
                        .length
                    }
                  </b>
                  <button
                    disabled={busy}
                    aria-label="Delete"
                    onClick={() => {
                      store(docs.filter((x) => x !== doc));
                      note(
                        Object.fromEntries(
                          Object.entries(notes).filter(
                            ([k]) => !k.startsWith(doc.id + "-"),
                          ),
                        ),
                      );
                      reset();
                      reference(-1);
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              {!docs.some((f) => f.id === 0) && (
                <button
                  onClick={() => store([sample, ...docs])}
                  disabled={docs.length >= 10}
                >
                  {t("Вернуть пример", "Restore demo")}
                </button>
              )}
              {!!docs.length && (
                <Export
                  value={docs
                    .map((f, i) =>
                      [
                        f.name,
                        ...results[i]
                          .filter((x) => !metric || x.level === metric)
                          .map(
                            (x) =>
                              loc(x) +
                              " · " +
                              x.title +
                              " · " +
                              levels()[x.level],
                          ),
                      ].join("\n"),
                    )
                    .join("\n\n")}
                />
              )}
              <p>
                {publicMode ? "TXT ≤ 1 MB · DOCX ≤ 5 MB · " : "PDF, DOCX, TXT · 5 MB · "}
                {t(
                  "До 80 страниц. Нужен текстовый слой. Загружайте только доверенные файлы.",
                  "Up to 80 pages. Text layer required. Trusted files only.",
                )}
              </p>
            </section>
          )}
          {tab === 2 && <Research history={history} setHistory={setHistory} />}
          {tab === 3 && <Builder />}
          {tab === 4 && d && (
            <section className="panel">
              <h2>{d.name}</h2>
              <label>
                {t(
                  "Сравнить текущий текст с эталоном",
                  "Compare with reference",
                )}
                <select
                  value={second}
                  onChange={(e) => {
                    reference(+e.target.value);
                    compare("");
                  }}
                >
                  <option value="-1">
                    {t("Выберите второй документ", "Choose another document")}
                  </option>
                  {docs
                    .filter((x) => x !== d)
                    .map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                </select>
              </label>
              <button
                disabled={second < 0}
                onClick={() => {
                  const ref = docs.find((x) => x.id === second);
                  if (ref) {
                    const result = diffLines(textOf(ref), textOf(d), {
                      timeout: 700,
                      maxEditLength: 2000,
                    });
                    compare(
                      result
                        ?.map(
                          (f) =>
                            (f.added ? "+ " : f.removed ? "− " : "  ") +
                            f.value
                              .trimEnd()
                              .replaceAll(
                                "\n",
                                f.added ? "\n+ " : f.removed ? "\n− " : "\n  ",
                              ),
                        )
                        .join("\n") ||
                        t("Слишком много отличий", "Too many changes"),
                    );
                  }
                }}
              >
                {t("Сравнить", "Compare")}
              </button>
              {difference && (
                <>
                  <Export value={difference} />
                  <pre>
                    {difference.split("\n").map((s, i) => (
                      <div
                        className={
                          s.startsWith("+")
                            ? "insert"
                            : s.startsWith("−")
                              ? "delete"
                              : ""
                        }
                        key={i}
                      >
                        {s}
                      </div>
                    ))}
                  </pre>
                </>
              )}
            </section>
          )}
          {tab === 5 && d && <Privacy value={textOf(d)} />}
          {tab === 6 && <CalculatorTool />}
          <footer>
            {t(
              "Справочный инструмент. Не заменяет консультацию юриста.",
              "For information only. Consult a qualified lawyer.",
            )}
          </footer>
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
