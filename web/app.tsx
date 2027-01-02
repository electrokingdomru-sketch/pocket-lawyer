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
  coverage,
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
import {ImportError, detectFormat, type ImportErrorCode, type ImportProgress} from "./public-errors.ts";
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
async function post(path: string, body: File | object, progress?:(p:ImportProgress)=>void,signal?:AbortSignal) {
  if(publicMode) return localRequest(path,body,progress,signal);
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

type DocumentItem = { id: number; name: string; pages: Page[]; missingPages?:number[];ocrPages?:number[];ocrIssue?:string };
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
  const photos=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null);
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
    () => docs.map((f) => analyze(f.pages, profile).map(r=>f.ocrPages?.length?{...r,manualOnly:true}:r)),
    [docs, profile],
  );
  const items = results[docs.indexOf(d)] ?? [];
  const checklist=React.useMemo(()=>d?coverage(d.pages):[],[d]);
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
  const [uploadProgress,setUploadProgress]=state("");
  const importCancel=useRef<AbortController|null>(null);
  function importError(code:ImportErrorCode,format:string){
    const labels:Record<ImportErrorCode,[string,string]>={
      COUNT:["В деле уже достигнут лимит в 10 файлов.","The case has reached its 10-file limit."],
      FORMAT:["Формат не распознан. Выберите PDF, DOCX, TXT, PNG или JPEG. HEIC не поддерживается.","Unsupported format. Choose PDF, DOCX, TXT, PNG or JPEG. HEIC is unsupported."],
      IMAGE_INVALID:["Изображение повреждено или не является поддерживаемым PNG/JPEG.","Invalid or unsupported PNG/JPEG image."],
      IMAGE_PIXELS:["Фото превышает 16 Мп или 6500 px по стороне. Уменьшите разрешение.","Photo exceeds 16 MP or 6500 px per side. Resize it."],
      IMAGE_COUNT:["Выберите от 1 до 10 фото в нужном порядке.","Choose 1–10 photos in the desired order."],
      IMAGE_SIZE:["Фото до 5 МБ каждое и 20 МБ суммарно.","Photos: up to 5 MB each and 20 MB total."],
      IMAGE_NO_TEXT:["На фото не распознан текст. Сделайте более чёткий снимок.","No text recognized. Try a clearer photo."],
      OLD_DOC:["Старый DOC не поддерживается. Сохраните как DOCX.","Old DOC is unsupported. Convert to DOCX."],
      EMPTY:["Файл пуст.","File is empty."],SIZE:[`Размер больше лимита (${format==="TXT"?"1":"5"} МБ).`,`File exceeds the ${format==="TXT"?"1":"5"} MB limit.`],
      PDF_SIGNATURE:["Файл не содержит заголовок PDF. Проверьте формат.","PDF header was not found."],
      PDF_ENGINE:["Модуль чтения PDF не загрузился. Перезапустите приложение или откройте сайт в Safari.","PDF reader failed to load. Reopen or use Safari."],
      PDF_PASSWORD:["PDF защищён паролем. Сохраните незашифрованную копию.","PDF is password protected. Save an unencrypted copy."],
      PDF_PARSE:["PDF не удалось разобрать. Возможно, файл повреждён или использует неподдерживаемые функции.","PDF parsing failed; the PDF may be damaged or unsupported."],
      PDF_NO_TEXT:["Ни на одной странице не найден текстовый слой. Возможно, это скан; нужно OCR (распознавание).","No text layer on any page. This may need OCR."],
      PDF_PAGES:["Превышен лимит 80 страниц либо отсутствуют страницы.","Page count is zero or exceeds 80."],
      TEXT_LIMIT:["Превышен лимит 250 000 знаков.","Exceeds 250,000 characters."],
      TXT_ENCODING:["TXT не в кодировке UTF-8.","TXT is not valid UTF-8."],
      TXT_INVALID:["Текст пуст или не является обычным текстом.","Empty or invalid plain text."],
      DOCX_INVALID:["Не удалось разобрать DOCX. Документ может содержать правки, вложения или повреждённую структуру.","DOCX cannot be read; it may contain revisions, embedded content or invalid structure."],
      WORKER:["Не удалось запустить локальное чтение. Попробуйте открыть сайт в Safari.","Local reader failed. Try opening the site in Safari."],
      TIMEOUT:["Локальное чтение не завершилось за допустимое время. Попробуйте меньший документ или Safari.","Reading timed out. Try a smaller document or Safari."],
      ANALYSIS:["Текст прочитан, но анализ не завершён.","Text was read but analysis failed."],
      OCR_ENGINE:["Модуль распознавания OCR не запустился или не прочитал страницу. Попробуйте Safari.","OCR could not start or read a page. Try Safari."],OCR_TIMEOUT:["OCR не завершилось за допустимое время.","OCR timed out."],OCR_UNAVAILABLE:["Браузер не поддерживает локальное распознавание сканов. Попробуйте актуальный Safari.","This browser does not support local OCR. Try an up-to-date Safari."],OCR_LIMIT:["Превышен лимит OCR: до 16 страниц сканов на документ.","OCR limit exceeded: 16 scanned pages per file."],CANCELLED:["Импорт отменён.","Import cancelled."]
    };return t(...labels[code])
  }
  async function upload(files: FileList | File[] | null, photoGroup=false) {
    if (!files?.length) return;
    wait(true);
    tell("");
    let fileInfo="",activeFormat="";
    const controller=new AbortController();importCancel.current=controller;
    try {
      if ((photoGroup?1:files.length) + docs.length > 10) throw new ImportError("COUNT");
      const batch = [];
      const inputs=Array.from(files);
      const groups=photoGroup?[inputs]:inputs.map(f=>[f]);
      for (const group of groups) {
        const f=group[0];
        fileInfo=f.name+" · "+(f.size/1e6).toFixed(2)+" MB";
        activeFormat=f.name.split(".").pop()!.toUpperCase();
        setUploadProgress(fileInfo+" — "+t("Проверяем формат","Checking format"));
        const ext = publicMode?await detectFormat(f):f.name.split(".").pop()!.toLowerCase();
        if(photoGroup&&(!publicMode||ext!=="image"))throw new ImportError("IMAGE_INVALID");
        if(photoGroup)fileInfo=t("Фото: ","Photos: ")+group.length+" · "+(group.reduce((n,f)=>n+f.size,0)/1e6).toFixed(2)+" MB";
        activeFormat=ext.toUpperCase();
        if (!["docx", "pdf", "txt", ...(publicMode?["image"]:[])].includes(ext))throw new ImportError("FORMAT");
        if(f.size>(publicMode&&ext==="txt"?1000000:5000000))throw new ImportError("SIZE");
        const { pages,missingPages,ocrPages,ocrIssue } = await post(ext==="image"?"file/images":"file/"+ext,ext==="image"?group:f,p=>setUploadProgress(fileInfo+" — "+(p.stage==="ocr-loading"?t("Загружаем локальные модели OCR (требуется интернет)","Loading local OCR models (internet required)")+(p.percent!==undefined?" "+p.percent+"%":""):p.stage==="ocr"?t("OCR, страница ","OCR, page ")+p.page+" / "+p.total+" · "+(p.percent??0)+"%":p.stage==="page"?t("Страница ","Page ")+p.page+" / "+p.total:t("Читаем локально","Reading locally"))),controller.signal);
        setUploadProgress(fileInfo+" — "+t("Анализируем текст","Analyzing text"));
        try{analyze(pages, profile)}catch{throw new ImportError("ANALYSIS")}
        batch.push({ pages,missingPages,ocrPages,ocrIssue, name: (photoGroup?t("Фото договора","Contract photos")+" ("+group.length+")":f.name)+(ocrPages?.length?" · OCR — "+t("возможны ошибки, сверьте с оригиналом, страницы ","errors possible, verify against original, pages ")+ocrPages.join(", "):"")+(missingPages?.length?" · "+t("НЕПОЛНЫЙ АНАЛИЗ","PARTIAL REVIEW")+" ("+missingPages.join(", ")+")":""), id: Date.now() + batch.length });
      }
      store([...docs, ...batch]);
      choose(batch[0]);
      if (batch.length > 1) jump(1);
    } catch(e) {
      if(publicMode){tell([fileInfo,activeFormat,importError(e instanceof ImportError?e.code:"WORKER",activeFormat)].filter(Boolean).join(" · "));return;}
      tell(
        t(
          publicMode ? "Публичная версия принимает PDF (включая сканы) и DOCX без правок до 5 МБ, TXT UTF-8 до 1 МБ, до 250 000 знаков и 80 страниц, до 10 файлов. Сканы распознаются локально. Зашифрованные PDF не поддерживаются." : "Загрузка отменена. Проверьте текстовый слой PDF, структуру DOCX без правок или кодировку TXT (UTF-8). До 5 МБ и 80 страниц, всего 10 файлов.",
          publicMode ? "Use text PDF or DOCX without revisions ≤ 5 MB, TXT UTF-8 ≤ 1 MB, up to 250,000 characters, 80 pages and 10 files. Scans use local OCR. Encrypted PDFs are unsupported." : "Batch cancelled. Check text PDF, DOCX without revisions or UTF-8 TXT. Up to 5 MB, 80 pages and 10 files total.",
        ),
      );
    } finally {
      wait(false);setUploadProgress("");importCancel.current=null;
      for(const input of [file,photos,camera])if(input.current)input.current.value="";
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
        : t(publicMode?"Выбрать PDF, DOCX, TXT":"Загрузить договор",publicMode?"Choose PDF, DOCX, TXT":"Upload contract")}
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
                (f.key==="unit-review"?"Clarify payment time units":f.key==="page-context"?"Review continuation on next page":"Conflicting payment terms"),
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
              {d.ocrPages?.length&&<strong>{t("OCR · не сверено с оригиналом","OCR · not verified against original")} </strong>}{f.quote}
              <ArrowUpRight />
            </button>
            <p>{f.why}</p>
            <div className="proposal">
              <strong>
                <Highlighter />
                {f.manualOnly ? t("Что проверить", "Manual review") : t("Предлагаемая редакция", "Proposed wording")}
              </strong>
              {d.ocrPages?.length?t("Сначала сверьте распознанный текст и цифры с оригиналом. Автоматический протокол недоступен для OCR.","Verify recognized text and figures against the original first. Automatic draft is disabled for OCR."):f.draft}
            </div>
            <div className="actions">
              {!f.manualOnly && <button
                className={on ? "added" : "outline"}
                onClick={() =>
                  pick(on ? selected.filter((x) => x !== i) : [...selected, i])
                }
              >
                {on ? <Check /> : <Plus />}
                {on ? t("В протоколе", "Included") : t("В протокол", "Include")}
              </button>}
              {src ? (
                <a target="_blank" rel="noreferrer" href={src.url}>
                  {t("Исторический фрагмент: ст.", "Historical excerpt: art.")} {src.article} {t("ГК РФ", "Civil Code")} ·{" "}
                  {src.edition}
                  <ArrowUpRight />
                </a>
              ) : <small>{t("Проверенная ссылка не найдена; правовой вывод не формируется.","No verified citation; no legal conclusion.")}</small>}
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
        accept={publicMode ? undefined : ".pdf,.docx,.txt"}
        onChange={(e) => upload(e.target.files)}
      />
      {publicMode&&<><input type="file" hidden multiple ref={photos} onChange={e=>void upload(e.target.files,true)}/><input type="file" hidden accept="image/jpeg,image/png" capture="environment" ref={camera} onChange={e=>void upload(e.target.files,true)}/></>}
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
          Pocket Lawyer <span>{publicMode?"0.1 RC · OCR":"0.1 RC"}</span>
          <div className="feedback-links"><a href="https://github.com/electrokingdomru-sketch/pocket-lawyer" target="_blank" rel="noopener noreferrer">GitHub</a> · <a href="https://github.com/electrokingdomru-sketch/pocket-lawyer/issues" target="_blank" rel="noopener noreferrer">{t("Отзыв / ошибка","Feedback / issue")}</a><small>{t("Не прикладывайте реальные договоры и персональные данные.","Never attach real contracts or personal data.")}</small></div>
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
          {publicMode && [0,1].includes(tab) && <details className="public-info"><summary>{t("Вставить текст договора", "Paste contract text")}</summary><textarea value={paste} maxLength={250000} onChange={e=>setPaste(e.target.value)} aria-label={t("Текст договора", "Contract text")}/><button disabled={busy||!paste.trim()} onClick={()=>{const val=paste;setPaste("");void upload([new File([val], t("Вставленный договор.txt","Pasted contract.txt"),{type:"text/plain"})])}}>{t("Разобрать текст", "Review text")}</button><p>{t("Можно открыть PDF (включая сканы), TXT или DOCX без правок. В Telegram на iPhone выберите «Файлы» или «Обзор»; если вложение недоступно, сохраните его в приложение Файлы или откройте сайт в Safari. Старый DOC сохраните как DOCX. Сканы распознаются локально (OCR, русский и английский), до 16 страниц сканов. Сверяйте результат с оригиналом.", "Also accepts PDF (including scans), TXT and DOCX without revisions. In Telegram on iPhone select Files/Browse; if unavailable save the file to Files or open in Safari. Convert old DOC to DOCX. Scans use local OCR (Russian and English), up to 16 scanned pages. Verify against original.")}</p></details>}
          {publicMode && [0,1,4].includes(tab) && <div className="public-info photo-actions"><button disabled={busy} onClick={()=>photos.current?.click()}>{t("Выбрать фото страниц","Choose page photos")}</button><button disabled={busy} onClick={()=>camera.current?.click()}>{t("Снять фото","Take photo")}</button><p>{t("PNG/JPEG, до 10 фото по порядку, 5 МБ и 16 Мп каждое, 20 МБ вместе. Камера открывается только по нажатию; если она недоступна, выберите сохранённые фото. HEIC не поддерживается. OCR может ошибаться: автоматический протокол отключён.","PNG/JPEG, up to 10 photos in order, 5 MB and 16 MP each, 20 MB total. Camera opens only when tapped; choose saved photos if unavailable. HEIC unsupported. OCR can be wrong: automatic draft disabled.")}</p></div>}
          {uploadProgress && <div><p role="status" aria-live="polite">{uploadProgress}</p><button onClick={()=>importCancel.current?.abort()}>{t("Отменить импорт","Cancel import")}</button></div>}
          {publicMode && !!d?.ocrPages?.length && <p role="alert" className="public-info">{t("OCR — машинное распознавание может содержать ошибки. Сверьте цитаты и цифры с оригиналом. Распознаны страницы: ","OCR may contain recognition errors. Verify quotes and figures against the original. Recognized pages: ")}{d.ocrPages.join(", ")}</p>}
          {publicMode && d?.ocrIssue && <p role="alert">{importError(d.ocrIssue as ImportErrorCode,"PDF")}</p>}
          {msg && <p role="alert">{msg}</p>}
          {publicMode && !!d?.missingPages?.length && <p role="alert" className="public-info">{t("Неполный анализ: нераспознанные страницы не проверены. Страницы: ","Partial analysis: unrecognized pages were not reviewed. Pages: ")}{d.missingPages.join(", ")}</p>}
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
                  <details className="panel" open>
                    <summary><strong>{t("Проверка состава договора","Contract coverage checklist")}</strong> · {checklist.filter(x=>x.found).length}/{checklist.length}</summary>
                    <p>{t("Наличие ключевых слов не подтверждает полноту или юридическую силу условия. Нет совпадения — проверьте приложения и непрочитанные страницы.", "Keyword matches do not establish completeness or validity. No match: check annexes and unread pages.")}</p>
                    <div className="coverage-grid">{checklist.map(x=><div key={x.key}><strong>{t(x.ru,x.en)}</strong><small>{x.found?t("Найден фрагмент","Candidate passage found"):t("Не найдено — проверить","Not found — verify")} {x.evidence?.page!=null?" · "+t("стр. ","p. ")+x.evidence.page:""}</small></div>)}</div>
                  </details>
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
                    {doc.name}{doc.missingPages?.length ? " · "+t("неполный анализ","partial review")+" ("+doc.missingPages.join(", ")+")":""}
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
                        t("Проверка состава: совпадения не доказывают полноту. Не найдено — проверить: ", "Coverage: matches do not prove completeness. Not found — verify: ")+coverage(f.pages).filter(x=>!x.found).map(x=>t(x.ru,x.en)).join(", "),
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
                {publicMode ? "TXT ≤ 1 MB · PDF/DOCX/PNG/JPEG ≤ 5 MB · " : "PDF, DOCX, TXT · 5 MB · "}
                {t(
                  publicMode?"До 80 страниц, включая до 16 страниц OCR. Загружайте только доверенные файлы.":"До 80 страниц. Нужен текстовый слой. Загружайте только доверенные файлы.",
                  publicMode?"Up to 80 pages, including up to 16 OCR scan pages. Trusted files only.":"Up to 80 pages. Text layer required. Trusted files only.",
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
                      ([d,ref].filter(x=>x.ocrPages?.length||x.missingPages?.length).map(x=>x.name).join("\n")||"")+(d.ocrPages?.length||ref.ocrPages?.length||d.missingPages?.length||ref.missingPages?.length?"\n\n":"")+(result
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
                        t("Слишком много отличий", "Too many changes")),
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
