# Deterministic scenario calculators (P2)

Existing `penalty` UI/function is unchanged. The new `explicit.ts` pure TypeScript API and standalone CLI are separate; no server or browser settings, external data, or model required. Output amounts are RUB decimal strings with comma separator. These are arithmetic scenarios only, not statutory rates, a production calendar, limitation terms, госпошлина or legal advice.

## Examples

```bash
node packages/legal-calculators/cli.ts '{"kind":"count-days","input":{"start":"2024-02-28","end":"2024-03-03","unit":"working","bounds":"inclusive","calendar":{"weekdays":[1,2,3,4,5],"closed":["2024-03-01"],"opened":["2024-03-02"]}}}'
# 3 days: explicitly closed Friday and opened Saturday; not an official calendar.
node packages/legal-calculators/cli.ts '{"kind":"deadline","input":{"start":"2024-02-28","days":2,"countFrom":"after-start","unit":"calendar"}}'
# 2024-03-01
node packages/legal-calculators/cli.ts '{"kind":"charge","input":{"principal":"1000.00","ratePercent":"0.5","days":3,"rateBasis":"daily","cap":"20"}}'
# charge 15,00 RUB, total 1015,00 RUB
node packages/legal-calculators/cli.ts '{"kind":"debt","input":{"principal":"1000","payments":["333.33","333.33"],"otherCharge":"0.01"}}'
# 333,35 outstanding
```

- Dates strict Gregorian YYYY-MM-DD (years 0001–9999), day arithmetic in UTC, no time-zone conversion.
- count-days: explicit inclusive, exclusive-start, exclusive-end, exclusive-both; same-day exclusive result zero. Reversed period rejected.
- deadline: days >= 1, include-start or after-start. Working calendars count only matching dates. No automatic transfer of a statutory deadline. Bounded maximum 36,500-day span or traversal.
- Working calendar is required for working-day calculations: ISO weekdays 1 (Mon) to 7 (Sun), nonempty distinct list; mandatory closed/opened arrays, up to 3,660 dates per array, no duplicates or conflicting exceptions. Explicit opened date overrides weekday, explicit closed date overrides weekday. No implied Russian holiday or official working day. Calendar forbidden with calendar-day mode.
- charge: constant user-supplied principal in RUB, percentage string with up to 4 decimal places, 0 to 1,000%; amounts up to 12 integer digits and 2 decimals. Explicit nonnegative integer days and daily, annual-365 or annual-366 basis; no inference of nominal vs statutory rate, leap convention or changes. Formula: principal × rate / 100 × days / denominator, denominator 1, 365 or 366 respectively. Exact integer arithmetic, single half-up rounding to kopeck; cap (absolute RUB amount, not a percent) then applied, total principal + charge. Zero cap means zero charge. Zero days/rate means zero charge. Uncapped output is rounded to kopeck.
- debt: principal + otherCharge minus sum of up to 1,000 explicit nonnegative payments, positive remainder is outstanding; negative remainder reported separately as overpayment. No legal payment allocation, changing balance, partial-period interest or compounding.
- Unknown fields, malformed values and unsupported kinds are refused. User must select the applicable rules and inputs with separately verified sources. No current-law claim or legal deadline is produced.

## P2 browser interface candidate
The Calculator screen now has a separate “Exact scenario calculators” section (RU/EN) above the retained original penalty tool. Choose one scenario; explicit choices start blank. Working weekdays must be selected manually. Closed/opened dates and payments are one entry per line; blank lists mean none. Repeated calendar dates and conflicting exceptions are refused, while repeated payment amounts are distinct payments. Blank cap means unlimited; explicit zero cap means zero charge. Money and percentage inputs use decimal text (no grouping spaces); the shared core performs exact calculation. No input truncation by UI maxLength: invalid or over-limit data is refused. Results display the sent assumptions and clear after any edit. No official holiday calendar, legal/statutory rates, filing or sending. All inputs and calculations remain in browser tab memory, including in loopback app.
