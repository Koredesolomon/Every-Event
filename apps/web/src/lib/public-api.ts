import { notFound } from "next/navigation";
import type { PublicEventDto, TicketView } from "@everyevent/shared";

const API = process.env.API_URL ?? "http://localhost:4000";

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${API}${path}`, { cache: "no-store" });
  if (response.status === 404 || response.status === 400) notFound();
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}`);
  return (await response.json()) as T;
}

export const getPublicEvent = (org: string, event: string) =>
  get<PublicEventDto>(`/public/events/${encodeURIComponent(org)}/${encodeURIComponent(event)}`);

export const getTicket = (code: string) => get<TicketView>(`/public/tickets/${encodeURIComponent(code)}`);
