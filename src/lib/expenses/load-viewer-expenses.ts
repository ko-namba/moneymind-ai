import { cache } from "react";
import { readViewerKey } from "@/lib/auth/viewer";
import { listExpenses } from "@/lib/expenses/repository";
import type { Expense } from "@/types/expense";

/**
 * 今の閲覧者に見える支出一覧。
 * 同じリクエストの中では1回だけデータベースへ行く。
 */
export const loadViewerExpenses = cache(async (): Promise<Expense[]> => {
  const viewerKey = await readViewerKey();
  return listExpenses(undefined, viewerKey);
});
