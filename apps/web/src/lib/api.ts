import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { EventDto } from "@everyevent/shared";

const API = process.env.API_URL ?? "http://localhost:4000";

/** GETs from the API on the server, as the signed-in person. */
export async function apiGet<T>(path: string): Promise<T | null> {
  const jar = await cookies();
  const response = await fetch(`${API}${path}`, { headers: { cookie: jar.toString() }, cache: "no-store" });
  if (response.status === 404) return null;
  // A role that may not see this screen sees a clear no-access screen instead of an error.
  if (response.status === 403) redirect("/no-access");
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}`);
  return (await response.json()) as T;
}

export const getEvents = async () => (await apiGet<EventDto[]>("/events")) ?? [];

export async function getEvent(id: string): Promise<EventDto> {
  // A malformed id is a 404 from us, not a server error.
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const event = await apiGet<EventDto>(`/events/${id}`);
  if (!event) notFound();
  return event;
}
