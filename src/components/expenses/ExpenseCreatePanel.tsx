"use client";

import { ExpenseForm } from "@/components/ExpenseForm";
import { NaturalInput } from "@/components/natural-input/NaturalInput";
import { useExpenseMutations } from "@/hooks/useExpenseMutations";

export function ExpenseCreatePanel() {
  const { addExpense } = useExpenseMutations();

  return (
    <>
      <section className="mm-page-section">
        <NaturalInput onSubmit={addExpense} />
      </section>
      <section className="mm-page-section">
        <ExpenseForm onSubmit={addExpense} />
      </section>
    </>
  );
}
