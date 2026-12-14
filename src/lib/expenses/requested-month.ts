import { redirect } from "next/navigation";
import {
  resolveYearMonthParam,
  type YearMonth,
} from "@/lib/expenses/year-month";

/** URL の month を解釈する。不正な値や未来の月は、そのページの今月表示へ戻す。 */
export function requestedMonth(
  value: string | undefined,
  path: "/" | "/expenses",
): YearMonth {
  const resolved = resolveYearMonthParam(value);
  if (!resolved.ok) {
    redirect(path);
  }
  return resolved.month;
}
