import { notFound } from "next/navigation";
import type { PublicEventDto, TicketView } from "@everyevent/shared";
import { apiUrl } from "./api-url";

async function get<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path), { cache: "no-store" });
  if (response.status === 404 || response.status === 400) notFound();
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}`);
  return (await response.json()) as T;
}

export const getPublicEvent = (org: string, event: string) =>
  get<PublicEventDto>(`/public/events/${encodeURIComponent(org)}/${encodeURIComponent(event)}`);

export const getTicket = (code: string) => get<TicketView>(`/public/tickets/${encodeURIComponent(code)}`);
