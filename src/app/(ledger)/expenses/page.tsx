import { ExpensesView } from "@/components/expenses/ExpensesView";
import { loadViewerExpenses } from "@/lib/expenses/load-viewer-expenses";
import { requestedMonth } from "@/lib/expenses/requested-month";
import { filterExpensesByMonth } from "@/lib/expenses/summary";

type ExpensesPageProps = {
  searchParams: Promise<{ month?: string }>;
};

export default async function ExpensesPage({ searchParams }: ExpensesPageProps) {
  const { month: monthParam } = await searchParams;
  const month = requestedMonth(monthParam, "/expenses");
  const expenses = await loadViewerExpenses();

  return (
    <ExpensesView
      month={month}
      monthExpenses={filterExpensesByMonth(expenses, month.year, month.month)}
    />
  );
}
