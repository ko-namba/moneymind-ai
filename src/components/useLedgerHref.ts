"use client";

import { useSearchParams } from "next/navigation";
import { ledgerPath, type LedgerPath } from "@/lib/expenses/year-month";

/** 表示中の月を保ったまま、ホームと支出一覧を行き来するリンクを作る */
export function useLedgerHref(): (path: LedgerPath) => string {
  const month = useSearchParams().get("month");
  return (path) => ledgerPath(path, month);
}
