export type EventReport = {
  event: { id: string; title: string; startsAt: string | null };
  confirmed: number;
  checkedIn: number;
  noShows: number;
  /** Bank transfers still unresolved. */
  waiting: number;
  byTicket: { name: string; confirmed: number; came: number }[];
  /** Check-ins per hour, in West Africa Time, from the first to the last hour with any. */
  timeline: { label: string; count: number }[];
  byZone: { name: string; confirmed: number; came: number }[];
};

export type HierarchyRow = {
  id: string | null;
  name: string;
  kind: 'district' | 'zone' | 'church' | 'unlisted';
  registered: number;
  checkedIn: number;
  noShows: number;
  /** Percent of registered who came, 0 to 100. */
  cameRate: number;
};

export type HierarchyReport = {
  event: { id: string; title: string };
  /** From the top down to the level being shown, for the breadcrumb. */
  path: { id: string; name: string; kind: 'district' | 'zone' | 'church' }[];
  /** What the rows are: districts at the top, then zones, then churches. */
  level: 'district' | 'zone' | 'church';
  totals: { registered: number; checkedIn: number; noShows: number; cameRate: number; children: number };
  rows: HierarchyRow[];
};
