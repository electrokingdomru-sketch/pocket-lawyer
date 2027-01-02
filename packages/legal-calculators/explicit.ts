// Pure arithmetic over explicitly supplied inputs. No statutory calendars, rates
// or deadlines are inferred. Dates are UTC civil-day ordinals, not timestamps.
const msDay = 86_400_000;
const maxSpan = 36_500;
const caution = "Арифметический сценарий по заданным параметрам. Правила закона, официальный календарь и юридические сроки не проверялись.";
type Obj = Record<string, unknown>;
function object(v: unknown, required: string[], optional: string[] = []): Obj {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw Error("Object");
  const o = v as Obj;
  if (!required.every(k => Object.hasOwn(o,k)) || !Object.keys(o).every(k => required.includes(k) || optional.includes(k))) throw Error("Fields");
  return o;
}
function integer(v: unknown, low: number, high: number): number {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < low || v > high) throw Error("Integer");
  return v;
}
function oneOf<T extends string>(v: unknown, list: readonly T[]): T {
  if (typeof v !== "string" || !list.includes(v as T)) throw Error("Choice");
  return v as T;
}
function dayString(v: number): string {
  const d = new Date(v * msDay);
  if (!Number.isFinite(d.getTime())) throw Error("Date");
  const s = d.toISOString().slice(0,10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith("0000")) throw Error("Date");
  return s;
}
function day(v: unknown): number {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v.startsWith("0000")) throw Error("Date");
  const n = Date.parse(v + "T00:00:00Z") / msDay;
  if (!Number.isInteger(n) || dayString(n) !== v) throw Error("Date");
  return n;
}
export type WorkingCalendar = {
  // ISO weekdays: Monday=1, Sunday=7. No implicit holidays or weekend transfers.
  weekdays: number[];
  closed: string[];
  opened: string[];
};
function calendar(v: unknown) {
  const o = object(v, ["weekdays","closed","opened"]);
  const weekdays = o.weekdays;
  if (!Array.isArray(weekdays) || weekdays.length < 1 || weekdays.length > 7) throw Error("Weekdays");
  const week = new Set(Array.from(weekdays, x => integer(x,1,7)));
  if (week.size !== weekdays.length) throw Error("Duplicate weekday");
  function exceptions(input: unknown) {
    if (!Array.isArray(input) || input.length > 3660) throw Error("Calendar exceptions");
    const result = new Set(Array.from(input,day));
    if (result.size !== input.length) throw Error("Duplicate exception");
    return result;
  }
  const closed = exceptions(o.closed), opened = exceptions(o.opened);
  if ([...closed].some(d=>opened.has(d))) throw Error("Conflicting calendar exceptions");
  return (d: number) => {
    if (closed.has(d)) return false;
    if (opened.has(d)) return true;
    const weekday = ((d + 3) % 7 + 7) % 7 + 1; // 1970-01-01 Thursday.
    return week.has(weekday);
  };
}
function counting(unit: unknown, cal: unknown) {
  const kind = oneOf(unit,["calendar","working"] as const);
  if (kind === "working") return calendar(cal);
  if (cal !== undefined) throw Error("Calendar not applicable");
  return (_: number) => true;
}
type Bounds = "inclusive"|"exclusive-start"|"exclusive-end"|"exclusive-both";
export function countDays(input: {
  start: string; end: string; bounds: Bounds; unit: "calendar"|"working"; calendar?: WorkingCalendar;
}) {
  const o = object(input,["start","end","bounds","unit"],["calendar"]);
  const start = day(o.start), end = day(o.end);
  if (end < start || end-start+1 > maxSpan) throw Error("Period");
  const bounds = oneOf(o.bounds,["inclusive","exclusive-start","exclusive-end","exclusive-both"] as const);
  const check = counting(o.unit,o.calendar);
  const a = start + Number(bounds==="exclusive-start"||bounds==="exclusive-both");
  const b = end - Number(bounds==="exclusive-end"||bounds==="exclusive-both");
  let days = 0;
  for(let d=a;d<=b;d++) if(check(d)) days++;
  return {days, caution};
}
export function deadline(input: {
  start: string; days: number; countFrom: "include-start"|"after-start";
  unit:"calendar"|"working"; calendar?: WorkingCalendar;
}) {
  const o = object(input,["start","days","countFrom","unit"],["calendar"]);
  const start = day(o.start), days = integer(o.days,1,maxSpan);
  const countFrom = oneOf(o.countFrom,["include-start","after-start"] as const);
  const check = counting(o.unit,o.calendar);
  const first = start + Number(countFrom==="after-start");
  let left = days;
  for(let d=first;d-start<=maxSpan;d++) {
    // Refuse rather than generate a date beyond the supported civil date domain.
    const date=dayString(d);
    if(check(d) && --left===0) return {date, days, caution};
  }
  throw Error("Period too long for this calendar");
}
function fixed(v: unknown, decimals: number): bigint {
  if (typeof v !== "string" || !new RegExp("^\\d{1,12}([.,]\\d{1,"+decimals+"})?$").test(v)) throw Error("Decimal");
  const [whole, fraction=""] = v.replace(",",".").split(".");
  return BigInt(whole + fraction.padEnd(decimals,"0"));
}
function money(n: bigint) { return String(n/100n)+","+String(n%100n).padStart(2,"0"); }
function halfUp(n: bigint, d: bigint) { return (2n*n + d)/(2n*d); }
// Constant outstanding amount throughout this scenario. Annual denominator must
// be chosen explicitly; no compounding, changing rates or automatic day counting.
export function charge(input: {
  principal: string; ratePercent: string; days: number;
  rateBasis:"daily"|"annual-365"|"annual-366"; cap?:string;
}) {
  const o=object(input,["principal","ratePercent","days","rateBasis"],["cap"]);
  const principal=fixed(o.principal,2), rate=fixed(o.ratePercent,4);
  const days=integer(o.days,0,maxSpan);
  const basis=oneOf(o.rateBasis,["daily","annual-365","annual-366"] as const);
  if(rate > 10_000_000n) throw Error("Rate too large");
  const denominator = 1_000_000n * (basis==="daily"?1n:basis==="annual-365"?365n:366n);
  const uncapped=halfUp(principal*rate*BigInt(days),denominator);
  const cap=Object.hasOwn(o,"cap")?fixed(o.cap,2):null;
  const applied=cap!==null&&cap<uncapped?cap:uncapped;
  return {principal:money(principal), days, rateBasis:basis, currency:"RUB",
    uncapped:money(uncapped), charge:money(applied), total:money(principal+applied),
    cap:cap===null?null:money(cap), rounding:"half-up to kopeck once", caution};
}
// Payment allocation/order is deliberately not inferred. This is aggregate
// arithmetic, not an interest-on-changing-balance calculation.
export function debt(input: { principal: string; payments: string[]; otherCharge:string }) {
  const o=object(input,["principal","payments","otherCharge"]);
  const principal=fixed(o.principal,2), other=fixed(o.otherCharge,2);
  if(!Array.isArray(o.payments)||o.payments.length>1000) throw Error("Payments");
  const paid=Array.from(o.payments).reduce((n:bigint,v:unknown)=>n+fixed(v,2),0n);
  const balance=principal+other-paid;
  return {currency:"RUB", principal:money(principal), otherCharge:money(other), paid:money(paid),
    outstanding:money(balance>0n?balance:0n), overpayment:money(balance<0n?-balance:0n), caution};
}
// JSON interface for the standalone CLI and future UI/server integration.
// Exact outer/inner keys are validated by the individual calculators.
export function runCalculator(input: unknown) {
  const o=object(input,["kind","input"]);
  switch(o.kind) {
    case "count-days": return countDays(o.input as Parameters<typeof countDays>[0]);
    case "deadline": return deadline(o.input as Parameters<typeof deadline>[0]);
    case "charge": return charge(o.input as Parameters<typeof charge>[0]);
    case "debt": return debt(o.input as Parameters<typeof debt>[0]);
    default: throw Error("Calculator kind");
  }
}
