function fixed(s: string, n: number) {
  if (!new RegExp("^\\d{1,12}([.,]\\d{1," + n + "})?$").test(s))
    throw Error("Number");
  const [a, b = ""] = s.replace(",", ".").split(".");
  return BigInt(a + b.padEnd(n, "0"));
}
export function penalty(
  amount: string,
  rate: string,
  start: string,
  end: string,
  cap = "",
) {
  const date = (s: string) => {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(s) ||
      new Date(s).toISOString().slice(0, 10) !== s
    )
      throw Error("Date");
    return Date.parse(s);
  };
  const days = 1 + (date(end) - date(start)) / 86400000;
  if (days < 1 || days > 36500 || fixed(rate, 4) > 1000000n)
    throw Error("Period");
  const value =
    (fixed(amount, 2) * fixed(rate, 4) * BigInt(days) + 500000n) / 1000000n;
  const total = cap && fixed(cap, 2) < value ? fixed(cap, 2) : value;
  return {
    days,
    rubles: String(total / 100n) + "," + String(total % 100n).padStart(2, "0"),
  };
}
