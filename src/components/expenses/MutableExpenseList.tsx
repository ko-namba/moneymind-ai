"use client";

import { ExpenseList } from "@/components/ExpenseList";
import { useExpenseMutations } from "@/hooks/useExpenseMutations";
import type { Expense, ExpenseCategory } from "@/types/expense";

type MutableExpenseListProps = {
  expenses: Expense[];
  title?: string;
  emptyMessage?: string;
  showTitle?: boolean;
  onCategorySelect?: (category: ExpenseCategory) => void;
};

export function MutableExpenseList({
  expenses,
  title,
  emptyMessage,
  showTitle,
  onCategorySelect,
}: MutableExpenseListProps) {
  const { removeExpense, editExpense } = useExpenseMutations();

  return (
    <ExpenseList
      expenses={expenses}
      title={title}
      emptyMessage={emptyMessage}
      showTitle={showTitle}
      onCategorySelect={onCategorySelect}
      onDelete={removeExpense}
      onEdit={editExpense}
    />
  );
}
