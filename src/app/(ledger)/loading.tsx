export default function Loading() {
  return (
    <div className="mm-page">
      <div className="flex items-center gap-3 py-4">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"
          style={{
            borderColor: "var(--mf-primary)",
            borderTopColor: "transparent",
          }}
        />
        <p className="text-sm" style={{ color: "var(--mf-text)" }}>
          読み込み中...
        </p>
      </div>
    </div>
  );
}
