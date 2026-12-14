"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import {
  createExpenseApi,
  deleteExpenseApi,
  updateExpenseApi,
} from "@/lib/expenses/client";
import type { ExpenseInput } from "@/types/expense";

/** 登録・更新・削除のあと、サーバーが描き直した一覧を受け取る */
export function useExpenseMutations() {
  const router = useRouter();

  const addExpense = useCallback(
    async (input: ExpenseInput) => {
      await createExpenseApi(input);
      router.refresh();
    },
    [router],
  );

  const removeExpense = useCallback(
    async (id: string) => {
      await deleteExpenseApi(id);
      router.refresh();
    },
    [router],
  );

  const editExpense = useCallback(
    async (id: string, input: ExpenseInput) => {
      await updateExpenseApi(id, input);
      router.refresh();
    },
    [router],
  );

  const refresh = useCallback(() => {
    router.refresh();
  }, [router]);

  return { addExpense, removeExpense, editExpense, refresh };
}
