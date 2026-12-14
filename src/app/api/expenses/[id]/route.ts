import { readViewerKey } from "@/lib/auth/viewer";
import { jsonError, jsonOk, publicErrorMessage } from "@/lib/api/response";
import {
  ExpenseNotFoundError,
  ExpenseProtectionError,
  deleteExpense,
  updateExpense,
} from "@/lib/expenses/repository";
import { expenseUpdateSchema } from "@/lib/validation/expense";
import { ZodError } from "zod";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RELOAD_MESSAGE = "ページを再読み込みしてから再度お試しください。";

function isValidUuid(id: string): boolean {
  return uuidRegex.test(id);
}

function mutationError(error: unknown, fallback: string) {
  if (error instanceof ExpenseNotFoundError) {
    return jsonError(error.message, 404);
  }
  if (error instanceof ExpenseProtectionError) {
    return jsonError(error.message, 503);
  }
  console.error(fallback, error);
  return jsonError(publicErrorMessage(error, fallback), 500);
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const viewerKey = await readViewerKey();
    if (!viewerKey) {
      return jsonError(RELOAD_MESSAGE, 401);
    }

    const { id } = await context.params;

    if (!isValidUuid(id)) {
      return jsonError("支出IDが不正です。", 400);
    }

    const body: unknown = await request.json();
    const input = expenseUpdateSchema.parse(body);

    if (Object.keys(input).length === 0) {
      return jsonError("更新する項目がありません。", 400);
    }

    const expense = await updateExpense(id, input, viewerKey);
    return jsonOk({ expense });
  } catch (error) {
    if (error instanceof ZodError) {
      const message = error.issues[0]?.message ?? "入力内容が不正です。";
      return jsonError(message, 400);
    }
    return mutationError(error, "支出の更新に失敗しました。");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const viewerKey = await readViewerKey();
    if (!viewerKey) {
      return jsonError(RELOAD_MESSAGE, 401);
    }

    const { id } = await context.params;

    if (!isValidUuid(id)) {
      return jsonError("支出IDが不正です。", 400);
    }

    await deleteExpense(id, viewerKey);
    return jsonOk({ success: true });
  } catch (error) {
    return mutationError(error, "支出の削除に失敗しました。");
  }
}
