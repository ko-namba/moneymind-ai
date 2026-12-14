/** ブラウザに保存する、httpOnly の閲覧者トークン */
export const VIEWER_COOKIE = "mm_viewer";

/**
 * middleware だけが付ける内部ヘッダ。
 * ルートハンドラはこちらを読み、ブラウザが直接送った値は middleware が消す。
 */
export const VIEWER_HEADER = "x-mm-viewer";

/** 32バイトをパディングなしの base64url にすると 43 文字 */
export const VIEWER_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function isViewerToken(value: string | null | undefined): value is string {
  return typeof value === "string" && VIEWER_TOKEN_PATTERN.test(value);
}
