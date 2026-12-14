import { readViewerKey } from "@/lib/auth/viewer";
import { consumeWriteRateLimit } from "@/lib/api/rate-limit";
import {
  jsonError,
  jsonOk,
  publicErrorMessage,
  rateLimitedResponse,
} from "@/lib/api/response";
import {
  ExpenseProtectionError,
  TooManyExpensesError,
  createExpense,
  listExpenses,
} from "@/lib/expenses/repository";
import {
  expenseCategorySchema,
  expenseInputSchema,
} from "@/lib/validation/expense";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

const RELOAD_MESSAGE = "ページを再読み込みしてから再度お試しください。";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryParam = searchParams.get("category") ?? undefined;

    const category = categoryParam
      ? expenseCategorySchema.parse(categoryParam)
      : undefined;

    const viewerKey = await readViewerKey();
    const expenses = await listExpenses(category, viewerKey);
    return jsonOk({ expenses });
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonError("カテゴリが不正です。", 400);
    }
    console.error("GET /api/expenses", error);
    return jsonError(
      publicErrorMessage(error, "支出一覧の取得に失敗しました。"),
      500,
    );
  }
}

export async function POST(request: Request) {
  try {
    const viewerKey = await readViewerKey();
    if (!viewerKey) {
      return jsonError(RELOAD_MESSAGE, 401);
    }

    if (!(await consumeWriteRateLimit(request, viewerKey))) {
      return rateLimitedResponse();
    }

    const body: unknown = await request.json();
    const input = expenseInputSchema.parse(body);
    const expense = await createExpense(input, viewerKey);
    return jsonOk({ expense }, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      const message = error.issues[0]?.message ?? "入力内容が不正です。";
      return NextResponse.json(
        {
          error: message,
          details: error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      );
    }
    if (error instanceof ExpenseProtectionError) {
      return jsonError(error.message, 503);
    }
    if (error instanceof TooManyExpensesError) {
      return rateLimitedResponse();
    }
    console.error("POST /api/expenses", error);
    return jsonError(
      publicErrorMessage(error, "支出の登録に失敗しました。"),
      500,
    );
  }
}
