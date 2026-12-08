import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { SessionUser } from "@everyevent/shared";
import { apiUrl } from "./api-url";

/** The signed-in person, read on the server from the session cookie. Null when signed out. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const response = await fetch(apiUrl("/auth/me"), {
    headers: { cookie: jar.toString() },
    cache: "no-store",
  });
  return response.ok ? ((await response.json()) as SessionUser) : null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  return user;
}
