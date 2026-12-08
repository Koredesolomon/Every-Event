import type { ApiError } from "@everyevent/shared";

export type AuthResult = { ok: true } | { ok: false; message: string; fieldErrors: Record<string, string> };

type AuthPath =
  | "auth/sign-in"
  | "auth/sign-up"
  | "auth/forgot-password"
  | "auth/reset-password"
  | "auth/verify-email"
  | "auth/resend-verification"
  | "contact"
  | "public/find-ticket";

/** POSTs JSON to the API through the /api proxy. Never throws: a dead network is reported like any other failure. */
export async function postJson(path: AuthPath, body: unknown): Promise<AuthResult> {
  try {
    const response = await fetch(`/api/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return { ok: true };
    const error = (await response.json().catch(() => null)) as ApiError | null;
    return { ok: false, message: error?.message ?? "Something went wrong. Try again.", fieldErrors: error?.fieldErrors ?? {} };
  } catch {
    return { ok: false, message: "We could not reach the server. Check your connection and try again.", fieldErrors: {} };
  }
}

/** The auth endpoints by their short names. */
export const postAuth = (path: "sign-in" | "sign-up" | "forgot-password" | "reset-password" | "verify-email" | "resend-verification", body: unknown) =>
  postJson(`auth/${path}`, body);
