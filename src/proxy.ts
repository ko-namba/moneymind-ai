import { NextResponse, type NextRequest } from "next/server";
import { isViewerToken, VIEWER_COOKIE, VIEWER_HEADER } from "@/lib/auth/viewer-token";

function createViewerToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function contentSecurityPolicy(): string {
  const isDev = process.env.NODE_ENV === "development";
  // Next.js はページデータを <script> の中に書く。nonce が付かないまま
  // strict-dynamic にすると、そのスクリプトも外部ファイルも止まり、画面が空になる。
  const scriptSrc = ["'self'", "'unsafe-inline'", isDev ? "'unsafe-eval'" : ""]
    .filter(Boolean)
    .join(" ");

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    isDev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");
}

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(VIEWER_HEADER);

  const existing = request.cookies.get(VIEWER_COOKIE)?.value;
  const token = isViewerToken(existing) ? existing : createViewerToken();
  requestHeaders.set(VIEWER_HEADER, token);

  const policy = contentSecurityPolicy();
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("Content-Security-Policy", policy);

  if (!isViewerToken(existing)) {
    response.cookies.set({
      name: VIEWER_COOKIE,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 400,
    });
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
