import { clearSessionCookieHeader, sessionCookieHeader } from "@/lib/session";

export function webAppBase(): string {
  return (
    process.env.WEB_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_WEB_APP_URL?.trim() ||
    "http://127.0.0.1:43123"
  ).replace(/\/$/, "");
}

export { clearSessionCookieHeader, sessionCookieHeader };
