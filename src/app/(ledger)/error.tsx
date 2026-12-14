"use client";

import { useEffect } from "react";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mm-page">
      <p className="mm-alert-error">
        支出の取得に失敗しました。時間をおいて再度お試しください。
      </p>
      <button type="button" className="mm-btn mt-4" onClick={reset}>
        再読み込み
      </button>
    </div>
  );
}
