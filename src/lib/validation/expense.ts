import { z } from "zod";
import { EXPENSE_CATEGORIES } from "@/types/expense";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

function isRealCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const expenseDateSchema = z
  .string()
  .regex(dateRegex, "日付は YYYY-MM-DD 形式で入力してください。")
  .refine(isRealCalendarDate, "実在する日付を入力してください。");

export const expenseInputSchema = z.object({
  amount: z.coerce
    .number({ message: "金額は数値で入力してください。" })
    .int("金額は整数で入力してください。")
    .positive("金額は1円以上で入力してください。")
    .max(10_000_000, "金額は1,000万円以下で入力してください。"),
  category: z.enum(EXPENSE_CATEGORIES, {
    message: "カテゴリが不正です。",
  }),
  description: z
    .string()
    .max(200, "メモは200文字以内で入力してください。")
    .default(""),
  date: expenseDateSchema,
});

export const expenseUpdateSchema = expenseInputSchema.partial();

export const expenseCategorySchema = z.enum(EXPENSE_CATEGORIES, {
  message: "カテゴリが不正です。",
});

export type ExpenseInputValidated = z.infer<typeof expenseInputSchema>;
