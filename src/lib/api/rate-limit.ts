import { createHash } from "crypto";
import { createSupabaseAdmin } from "@/lib/db/supabase";

/**
 * 簡易レート制限（サーバーのメモリ上でカウント）。
 * データベースの consume_rate_limit が使えないときの予備。
 * Vercel ではインスタンスごとにカウントが分かれ、再起動でリセットされる。
 */
type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5_000;

function pruneExpired(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

/** 上限内なら true。超えていれば false を返す */
export function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now();

  if (buckets.size > MAX_BUCKETS) {
    pruneExpired(now);
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (bucket.count >= limit) {
    return false;
  }

  bucket.count += 1;
  return true;
}

/**
 * 接続元の識別。先頭の x-forwarded-for は呼び出し側が偽装できるため使わない。
 * Vercel が付ける x-real-ip を優先し、なければ転送ヘッダの末尾を使う。
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const parts = request.headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return parts?.at(-1) || "unknown";
}

function bucketKey(label: string): string {
  return createHash("sha256").update(label).digest("hex").slice(0, 32);
}

/**
 * Supabase に回数を記録する。サーバが複数台でも同じ上限になる。
 * 関数が未作成のときはメモリ上のカウントに戻す。
 */
export async function consumeSharedRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  try {
    const supabase = createSupabaseAdmin();
    const { data, error } = await supabase.rpc("consume_rate_limit", {
      p_bucket_key: bucketKey(key),
      p_max_count: limit,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      console.error("consume_rate_limit を利用できないためメモリ制限に戻します:", error.message);
      return consumeRateLimit(key, limit, windowSeconds * 1000);
    }

    return data === true;
  } catch (error) {
    console.error("consume_rate_limit の呼び出しに失敗しました:", error);
    return consumeRateLimit(key, limit, windowSeconds * 1000);
  }
}

const AI_PER_VIEWER_LIMIT = 10;
const AI_PER_VIEWER_WINDOW_SECONDS = 60;
const AI_GLOBAL_LIMIT = 60;
const AI_GLOBAL_WINDOW_SECONDS = 60 * 60;

/** AI API。閲覧者ごと（10回/分）と全体（60回/時） */
export async function consumeAIRateLimit(
  request: Request,
  scope: string,
  viewerKey: string,
): Promise<boolean> {
  const ip = getClientIp(request);
  const viewerAllowed = await consumeSharedRateLimit(
    `${scope}:viewer:${viewerKey}`,
    AI_PER_VIEWER_LIMIT,
    AI_PER_VIEWER_WINDOW_SECONDS,
  );
  if (!viewerAllowed) return false;

  const ipAllowed = await consumeSharedRateLimit(
    `${scope}:ip:${ip}`,
    AI_PER_VIEWER_LIMIT,
    AI_PER_VIEWER_WINDOW_SECONDS,
  );
  if (!ipAllowed) return false;

  return consumeSharedRateLimit(
    `${scope}:global`,
    AI_GLOBAL_LIMIT,
    AI_GLOBAL_WINDOW_SECONDS,
  );
}

const WRITE_PER_VIEWER_LIMIT = 15;
const WRITE_WINDOW_SECONDS = 60 * 60;
const WRITE_GLOBAL_LIMIT = 60;

/** 支出の登録。閲覧者・接続元ごとに 15回/時、全体で 60回/時 */
export async function consumeWriteRateLimit(
  request: Request,
  viewerKey: string,
): Promise<boolean> {
  const ip = getClientIp(request);
  const viewerAllowed = await consumeSharedRateLimit(
    `expense:viewer:${viewerKey}`,
    WRITE_PER_VIEWER_LIMIT,
    WRITE_WINDOW_SECONDS,
  );
  if (!viewerAllowed) return false;

  const ipAllowed = await consumeSharedRateLimit(
    `expense:ip:${ip}`,
    WRITE_PER_VIEWER_LIMIT,
    WRITE_WINDOW_SECONDS,
  );
  if (!ipAllowed) return false;

  return consumeSharedRateLimit("expense:global", WRITE_GLOBAL_LIMIT, WRITE_WINDOW_SECONDS);
}

