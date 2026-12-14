import { ExpenseCreatePanel } from "@/components/expenses/ExpenseCreatePanel";
import { ExpenseMonthSection } from "@/components/expenses/ExpenseMonthSection";
import { MonthNavigator } from "@/components/MonthNavigator";
import { formatYearMonth, type YearMonth } from "@/lib/expenses/year-month";
import type { Expense } from "@/types/expense";

type ExpensesViewProps = {
  month: YearMonth;
  monthExpenses: Expense[];
};

export function ExpensesView({ month, monthExpenses }: ExpensesViewProps) {
  return (
    <div className="mm-page">
      <section className="mm-page-section space-y-4">
        <MonthNavigator month={month} basePath="/expenses" />
        <ExpenseMonthSection
          key={formatYearMonth(month)}
          month={month}
          expenses={monthExpenses}
        />
      </section>
      <ExpenseCreatePanel />
    </div>
  );
}
