import { DashboardView } from "@/components/dashboard/DashboardView";
import { loadViewerExpenses } from "@/lib/expenses/load-viewer-expenses";
import { requestedMonth } from "@/lib/expenses/requested-month";
import {
  calcCategoryMonthlyComparisons,
  calcCategoryTotals,
  calcMonthlyComparison,
  filterExpensesByMonth,
} from "@/lib/expenses/summary";

type HomeProps = {
  searchParams: Promise<{ month?: string }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const { month: monthParam } = await searchParams;
  const month = requestedMonth(monthParam, "/");
  const referenceDate = new Date(month.year, month.month - 1, 1);
  const expenses = await loadViewerExpenses();
  const monthExpenses = filterExpensesByMonth(
    expenses,
    month.year,
    month.month,
  );

  return (
    <DashboardView
      month={month}
      expenseCount={expenses.length}
      monthExpenses={monthExpenses}
      recentExpenses={expenses.slice(0, 5)}
      monthlySummary={calcMonthlyComparison(expenses, referenceDate)}
      categoryTotals={calcCategoryTotals(monthExpenses)}
      categoryComparisons={calcCategoryMonthlyComparisons(
        expenses,
        referenceDate,
      )}
    />
  );
}
