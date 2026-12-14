"use client";

import { formatYen } from "@/lib/expenses/format";
import type { NaturalInputResponse } from "@/lib/expenses/client";

type ParsePreviewProps = {
  result: NaturalInputResponse;
  submitting: boolean;
  onRegister: (result: NaturalInputResponse) => void;
};

export function ParsePreview({
  result,
  submitting,
  onRegister,
}: ParsePreviewProps) {
  return (
    <div className="mt-4 space-y-3 mm-soft-surface p-4">
      <p className="text-sm" style={{ color: "var(--mf-text)" }}>
        {result.message}
      </p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs" style={{ color: "var(--mf-text)" }}>
            金額
          </dt>
          <dd className="font-semibold" style={{ color: "var(--mf-text-strong)" }}>
            {formatYen(result.input.amount)}
          </dd>
        </div>
        <div>
          <dt className="text-xs" style={{ color: "var(--mf-text)" }}>
            カテゴリ
          </dt>
          <dd className="font-semibold" style={{ color: "var(--mf-text-strong)" }}>
            {result.input.category}
          </dd>
        </div>
        <div>
          <dt className="text-xs" style={{ color: "var(--mf-text)" }}>
            メモ
          </dt>
          <dd className="font-semibold" style={{ color: "var(--mf-text-strong)" }}>
            {result.input.description || "（メモなし）"}
          </dd>
        </div>
        <div>
          <dt className="text-xs" style={{ color: "var(--mf-text)" }}>
            日付
          </dt>
          <dd className="font-semibold" style={{ color: "var(--mf-text-strong)" }}>
            {result.input.date}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => onRegister(result)}
        disabled={submitting}
        className="mm-btn-accent mt-4"
      >
        {submitting ? "登録中..." : "この内容で登録"}
      </button>
    </div>
  );
}
