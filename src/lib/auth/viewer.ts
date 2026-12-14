import { createHash } from "crypto";
import { headers } from "next/headers";
import { isViewerToken, VIEWER_HEADER } from "@/lib/auth/viewer-token";

export { VIEWER_COOKIE, VIEWER_HEADER, isViewerToken } from "@/lib/auth/viewer-token";

/** Cookie の生値ではなく、SHA-256 をデータベースに保存する */
export function hashViewerToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function readViewerKey(): Promise<string | null> {
  const token = (await headers()).get(VIEWER_HEADER);
  if (!isViewerToken(token)) {
    return null;
  }
  return hashViewerToken(token);
}
