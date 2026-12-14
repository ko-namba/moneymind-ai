"use client";

import { useMemo, useState } from "react";
import { CategoryBreakdownModal } from "@/components/CategoryBreakdownModal";
import { CategoryBreakdownPicker } from "@/components/CategoryBreakdownPicker";
import { MutableExpenseList } from "@/components/expenses/MutableExpenseList";
import { calcTotal, groupExpensesByCategory } from "@/lib/expenses/summary";
import type { YearMonth } from "@/lib/expenses/year-month";
import type { Expense, ExpenseCategory } from "@/types/expense";

type ExpenseMonthSectionProps = {
  month: YearMonth;
  expenses: Expense[];
};

export function ExpenseMonthSection({
  month,
  expenses,
}: ExpenseMonthSectionProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ExpenseCategory | null>(null);

  const expensesByCategory = useMemo(
    () => groupExpensesByCategory(expenses),
    [expenses],
  );
  const selectedItems = selectedCategory
    ? (expensesByCategory.get(selectedCategory) ?? [])
    : [];

  return (
    <>
      {expenses.length > 0 && (
        <CategoryBreakdownPicker
          expenses={expenses}
          onSelectCategory={setSelectedCategory}
        />
      )}

      <MutableExpenseList
        expenses={expenses}
        title={`${month.year}年${month.month}月の支出一覧`}
        emptyMessage={`${month.year}年${month.month}月の支出はありません。`}
        onCategorySelect={setSelectedCategory}
      />

      {selectedCategory && (
        <CategoryBreakdownModal
          category={selectedCategory}
          items={selectedItems}
          total={calcTotal(selectedItems)}
          onClose={() => setSelectedCategory(null)}
        />
      )}
    </>
  );
}
