import Link from "next/link";
import { CategoryChart } from "@/components/CategoryChart";
import { DevSeedControl } from "@/components/dashboard/DevSeedControl";
import { ExpenseCreatePanel } from "@/components/expenses/ExpenseCreatePanel";
import { MutableExpenseList } from "@/components/expenses/MutableExpenseList";
import { MonthNavigator } from "@/components/MonthNavigator";
import { MonthlySummary } from "@/components/MonthlySummary";
import type {
  CategoryMonthlyComparison,
  CategoryTotal,
  MonthlyComparison,
} from "@/lib/expenses/summary";
import { formatYearMonth, type YearMonth } from "@/lib/expenses/year-month";
import type { Expense } from "@/types/expense";

type DashboardViewProps = {
  month: YearMonth;
  expenseCount: number;
  monthExpenses: Expense[];
  recentExpenses: Expense[];
  monthlySummary: MonthlyComparison;
  categoryTotals: CategoryTotal[];
  categoryComparisons: CategoryMonthlyComparison[];
};

export function DashboardView(props: DashboardViewProps) {
  const monthLabel = `${props.month.year}年${props.month.month}月`;
  const monthKey = formatYearMonth(props.month);

  return (
    <div className="mm-page">
      {process.env.NODE_ENV === "development" && (
        <DevSeedControl expenseCount={props.expenseCount} />
      )}

      <section className="mm-page-section space-y-4">
        <MonthNavigator month={props.month} basePath="/" />
        <CategoryChart
          key={monthKey}
          data={props.categoryTotals}
          comparisons={props.categoryComparisons}
          expenses={props.monthExpenses}
          title={`${monthLabel}の支出`}
          titleClassName="text-2xl sm:text-3xl text-center"
          emptyMessage={`${monthLabel}の支出データがありません。`}
        />
      </section>

      <section className="mm-page-section">
        <MonthlySummary summary={props.monthlySummary} />
      </section>

      <ExpenseCreatePanel />

      <section className="mm-page-section space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="mm-section-title">最近の支出</h2>
          <Link href={`/expenses?month=${monthKey}`} className="mm-link-accent">
            すべて見る
          </Link>
        </div>
        <MutableExpenseList
          expenses={props.recentExpenses}
          showTitle={false}
          emptyMessage="まだ支出がありません。上のフォームから登録してみましょう。"
        />
      </section>
    </div>
  );
}
