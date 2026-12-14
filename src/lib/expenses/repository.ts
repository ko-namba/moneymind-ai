import { buildExpenseEmbeddingContent, mapRowToExpense } from "@/lib/expenses/format";
import { formatSupabaseConnectionError } from "@/lib/db/connection-error";
import { createSupabaseAdmin } from "@/lib/db/supabase";
import { syncExpenseEmbedding } from "@/lib/rag/sync-embedding";
import type { Expense, ExpenseInput } from "@/types/expense";
import type { ExpenseInputValidated } from "@/lib/validation/expense";

const EXPENSE_COLUMNS =
  "id, amount, category, description, date, created_at, owner_key";

const PERSONAL_EXPENSE_LIMIT = 30;

type ExpenseRow = {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  created_at: string;
  owner_key?: string | null;
};

export class ExpenseNotFoundError extends Error {
  constructor() {
    super("支出が見つかりません。");
    this.name = "ExpenseNotFoundError";
  }
}

export class ExpenseProtectionError extends Error {
  constructor() {
    super("支出の変更は現在できません。");
    this.name = "ExpenseProtectionError";
  }
}

export class TooManyExpensesError extends Error {
  constructor() {
    super("登録が多すぎます。しばらく待ってから再度お試しください。");
    this.name = "TooManyExpensesError";
  }
}

function isMissingOwnerColumn(error: { message?: string } | null): boolean {
  const message = error?.message ?? "";
  return /owner_key/i.test(message) && /does not exist|schema cache|could not find/i.test(message);
}

function assertViewerKey(viewerKey: string) {
  if (!/^[0-9a-f]{64}$/.test(viewerKey)) {
    throw new Error("閲覧者の識別子が不正です。");
  }
}

function toExpense(row: ExpenseRow, viewerKey: string | null, columnReady: boolean): Expense {
  return {
    ...mapRowToExpense(row),
    mutable: columnReady && viewerKey !== null && row.owner_key === viewerKey,
  };
}

let warnedMissingColumn = false;

function warnMissingColumn() {
  if (warnedMissingColumn) return;
  warnedMissingColumn = true;
  console.error(
    "expenses.owner_key がありません。Supabase の SQL Editor で docs/supabase/security.sql を実行してください。",
  );
}

export async function listExpenses(
  category: string | undefined,
  viewerKey: string | null,
): Promise<Expense[]> {
  if (viewerKey) assertViewerKey(viewerKey);

  const supabase = createSupabaseAdmin();
  let query = supabase
    .from("expenses")
    .select(EXPENSE_COLUMNS)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (category) {
    query = query.eq("category", category);
  }

  query = viewerKey
    ? query.or(`owner_key.is.null,owner_key.eq.${viewerKey}`)
    : query.is("owner_key", null);

  const { data, error } = await query;

  if (error && isMissingOwnerColumn(error)) {
    warnMissingColumn();
    return listExpensesWithoutOwner(category);
  }

  if (error) {
    throw new Error(
      formatSupabaseConnectionError("支出一覧の取得に失敗しました。", error),
    );
  }

  return (data as ExpenseRow[]).map((row) => toExpense(row, viewerKey, true));
}

async function listExpensesWithoutOwner(category?: string): Promise<Expense[]> {
  const supabase = createSupabaseAdmin();
  let query = supabase
    .from("expenses")
    .select("id, amount, category, description, date, created_at")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (category) {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(
      formatSupabaseConnectionError("支出一覧の取得に失敗しました。", error),
    );
  }

  return (data as ExpenseRow[]).map((row) => toExpense(row, null, false));
}

export async function createExpense(
  input: ExpenseInputValidated,
  viewerKey: string,
): Promise<Expense> {
  assertViewerKey(viewerKey);
  const supabase = createSupabaseAdmin();

  const { count, error: countError } = await supabase
    .from("expenses")
    .select("id", { count: "exact" })
    .eq("owner_key", viewerKey)
    .limit(1);

  if (countError && isMissingOwnerColumn(countError)) {
    warnMissingColumn();
    throw new ExpenseProtectionError();
  }

  if (countError) {
    throw new Error(
      formatSupabaseConnectionError("支出件数の確認に失敗しました。", countError),
    );
  }

  if ((count ?? 0) >= PERSONAL_EXPENSE_LIMIT) {
    throw new TooManyExpensesError();
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      amount: input.amount,
      category: input.category,
      description: input.description,
      date: input.date,
      owner_key: viewerKey,
    })
    .select(EXPENSE_COLUMNS)
    .single();

  if (error && isMissingOwnerColumn(error)) {
    warnMissingColumn();
    throw new ExpenseProtectionError();
  }

  if (error || !data) {
    throw new Error(
      formatSupabaseConnectionError("支出の登録に失敗しました。", error),
    );
  }

  const row = data as ExpenseRow;
  const expense = toExpense(row, viewerKey, true);
  const content = buildExpenseEmbeddingContent(expense);

  const { error: embeddingError } = await supabase.from("expense_embeddings").insert({
    expense_id: expense.id,
    content,
    embedding: null,
  });

  if (embeddingError) {
    await supabase.from("expenses").delete().eq("id", expense.id).eq("owner_key", viewerKey);
    throw new Error(
      `支出メタデータの登録に失敗しました: ${embeddingError.message}`,
    );
  }

  await syncExpenseEmbedding(expense.id, content);

  return expense;
}

export async function updateExpense(
  id: string,
  input: Partial<ExpenseInput>,
  viewerKey: string,
): Promise<Expense> {
  assertViewerKey(viewerKey);
  const supabase = createSupabaseAdmin();

  const { data, error } = await supabase
    .from("expenses")
    .update(input)
    .eq("id", id)
    .eq("owner_key", viewerKey)
    .select(EXPENSE_COLUMNS)
    .maybeSingle();

  if (error) {
    if (isMissingOwnerColumn(error)) {
      warnMissingColumn();
      throw new ExpenseProtectionError();
    }
    if (error.code === "PGRST116") {
      throw new ExpenseNotFoundError();
    }
    throw new Error(`支出の更新に失敗しました: ${error.message}`);
  }

  if (!data) {
    throw new ExpenseNotFoundError();
  }

  const expense = toExpense(data as ExpenseRow, viewerKey, true);
  const content = buildExpenseEmbeddingContent(expense);

  const { error: embeddingError } = await supabase
    .from("expense_embeddings")
    .update({ content, embedding: null })
    .eq("expense_id", id);

  if (embeddingError) {
    throw new Error(
      `支出メタデータの更新に失敗しました: ${embeddingError.message}`,
    );
  }

  await syncExpenseEmbedding(id, content);

  return expense;
}

export async function deleteExpense(id: string, viewerKey: string): Promise<void> {
  assertViewerKey(viewerKey);
  const supabase = createSupabaseAdmin();

  const { data, error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", id)
    .eq("owner_key", viewerKey)
    .select("id");

  if (error && isMissingOwnerColumn(error)) {
    warnMissingColumn();
    throw new ExpenseProtectionError();
  }

  if (error) {
    throw new Error(`支出の削除に失敗しました: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new ExpenseNotFoundError();
  }
}
