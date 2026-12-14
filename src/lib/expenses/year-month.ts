/** 家計の「今月」は日本時間で決める。公開サーバーが UTC でも月がずれない。 */
const TOKYO_TIME_ZONE = "Asia/Tokyo";

const YEAR_MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

export type MonthNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type YearMonth = {
  year: number;
  month: MonthNumber;
};

export type LedgerPath = "/" | "/expenses" | "/chat";

export function currentYearMonth(now = new Date()): YearMonth {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TOKYO_TIME_ZONE,
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);

  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);

  return {
    year,
    month: month as MonthNumber,
  };
}

export function formatYearMonth({ year, month }: YearMonth): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function shiftYearMonth(value: YearMonth, delta: number): YearMonth {
  const date = new Date(Date.UTC(value.year, value.month - 1 + delta, 1));
  return {
    year: date.getUTCFullYear(),
    month: (date.getUTCMonth() + 1) as MonthNumber,
  };
}

export function isAfterCurrentMonth(value: YearMonth, now = new Date()): boolean {
  const current = currentYearMonth(now);
  return value.year > current.year || (value.year === current.year && value.month > current.month);
}

export function resolveYearMonthParam(
  value: string | undefined,
  now = new Date(),
): { ok: true; month: YearMonth } | { ok: false } {
  if (value === undefined) {
    return { ok: true, month: currentYearMonth(now) };
  }

  const match = YEAR_MONTH_PATTERN.exec(value);
  if (!match) {
    return { ok: false };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    return { ok: false };
  }

  const parsed: YearMonth = { year, month: month as MonthNumber };
  if (isAfterCurrentMonth(parsed, now)) {
    return { ok: false };
  }

  return { ok: true, month: parsed };
}

/** ホームと支出一覧のあいだで、表示中の月をクエリとして持ち運ぶ */
export function ledgerPath(path: LedgerPath, monthParam: string | null): string {
  if (path === "/chat" || monthParam === null) {
    return path;
  }

  const resolved = resolveYearMonthParam(monthParam);
  if (!resolved.ok) {
    return path;
  }

  return `${path}?month=${formatYearMonth(resolved.month)}`;
}
