"use client";

import { useState } from "react";
import { ParsePreview } from "@/components/natural-input/ParsePreview";
import {
  parseNaturalInputApi,
  type NaturalInputResponse,
} from "@/lib/expenses/client";
import type { ExpenseInput } from "@/types/expense";

const EXAMPLE_INPUTS = [
  "ランチ500円",
  "電車代280円",
  "映画2000円",
  "ドラッグストア1200円",
] as const;

type DraftPhase =
  | { status: "editing" }
  | { status: "parsing" }
  | { status: "preview"; result: NaturalInputResponse }
  | { status: "submitting"; result: NaturalInputResponse }
  | { status: "registered" }
  | { status: "error"; message: string; result: NaturalInputResponse | null };

type NaturalInputProps = {
  onSubmit: (input: ExpenseInput) => Promise<void>;
};

function previewOf(phase: DraftPhase): NaturalInputResponse | null {
  if (phase.status === "preview" || phase.status === "submitting") {
    return phase.result;
  }
  if (phase.status === "error") {
    return phase.result;
  }
  return null;
}

export function NaturalInput({ onSubmit }: NaturalInputProps) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<DraftPhase>({ status: "editing" });

  const busy = phase.status === "parsing" || phase.status === "submitting";
  const preview = previewOf(phase);

  async function parseText() {
    const trimmed = text.trim();
    if (!trimmed) {
      setPhase({
        status: "error",
        message: "入力内容を入力してください。",
        result: null,
      });
      return;
    }

    setPhase({ status: "parsing" });
    try {
      const result = await parseNaturalInputApi(trimmed);
      setPhase({ status: "preview", result });
    } catch (error) {
      setPhase({
        status: "error",
        message: error instanceof Error ? error.message : "解析に失敗しました。",
        result: null,
      });
    }
  }

  async function register(result: NaturalInputResponse) {
    setPhase({ status: "submitting", result });
    try {
      await onSubmit(result.input);
      setText("");
      setPhase({ status: "registered" });
    } catch (error) {
      setPhase({
        status: "error",
        message: error instanceof Error ? error.message : "登録に失敗しました。",
        result,
      });
    }
  }

  return (
    <section className="mm-section">
      <h2 className="mm-section-title">かんたん入力</h2>
      <p className="mt-2 text-sm" style={{ color: "var(--mf-text)" }}>
        「ランチ500円」のように書くと、金額とカテゴリを読み取ります。
      </p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void parseText();
            }
          }}
          placeholder="例: ランチ500円"
          className="mm-input flex-1"
        />
        <button
          type="button"
          onClick={() => void parseText()}
          disabled={busy}
          className="mm-btn-accent shrink-0"
        >
          {phase.status === "parsing" ? "読み取り中..." : "読み取る"}
        </button>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {EXAMPLE_INPUTS.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => {
              setText(example);
              setPhase({ status: "editing" });
            }}
            className="mm-chip"
          >
            {example}
          </button>
        ))}
      </div>

      {phase.status === "error" && phase.result === null && (
        <p className="mt-3 mm-alert-error">{phase.message}</p>
      )}

      {preview && (
        <ParsePreview
          result={preview}
          submitting={phase.status === "submitting"}
          onRegister={(result) => void register(result)}
        />
      )}

      {phase.status === "error" && phase.result !== null && (
        <p className="mt-3 mm-alert-error">{phase.message}</p>
      )}

      {phase.status === "registered" && (
        <p className="mt-3 mm-alert-success">支出を登録しました。</p>
      )}
    </section>
  );
}
