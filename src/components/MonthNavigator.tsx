import Link from "next/link";
import {
  formatYearMonth,
  isAfterCurrentMonth,
  shiftYearMonth,
  type YearMonth,
} from "@/lib/expenses/year-month";

type MonthNavigatorProps = {
  month: YearMonth;
  basePath: "/" | "/expenses";
};

/** 年月を前後に切り替えるナビゲーション。選んだ月は URL に残る。 */
export function MonthNavigator({ month, basePath }: MonthNavigatorProps) {
  const previous = shiftYearMonth(month, -1);
  const next = shiftYearMonth(month, 1);
  const hrefFor = (value: YearMonth) =>
    `${basePath}?month=${formatYearMonth(value)}`;

  return (
    <div className="flex items-center justify-center gap-4">
      <Link
        href={hrefFor(previous)}
        className="mm-btn-outline px-3 py-2"
        aria-label="前の月へ"
      >
        ←
      </Link>
      <p
        className="min-w-[8rem] text-center text-base font-semibold"
        style={{ color: "var(--mf-text-strong)" }}
      >
        {month.year}年{month.month}月
      </p>
      {isAfterCurrentMonth(next) ? (
        <button
          type="button"
          className="mm-btn-outline px-3 py-2"
          disabled
          aria-label="次の月へ"
        >
          →
        </button>
      ) : (
        <Link
          href={hrefFor(next)}
          className="mm-btn-outline px-3 py-2"
          aria-label="次の月へ"
        >
          →
        </Link>
      )}
    </div>
  );
}
