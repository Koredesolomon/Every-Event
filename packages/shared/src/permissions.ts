import { z } from 'zod';

/** "staff" is the old name for check-in staff, kept so existing rows still work. */
export const ROLES = ['owner', 'admin', 'finance', 'checkin', 'viewer'] as const;
export type Role = (typeof ROLES)[number] | 'staff';

export const roleSchema = z.enum(ROLES);

export const ROLE_LABELS: Record<(typeof ROLES)[number], string> = {
  owner: 'Owner',
  admin: 'Admin',
  finance: 'Finance',
  checkin: 'Check-in',
  viewer: 'Viewer',
};

export const ROLE_SUMMARY: Record<(typeof ROLES)[number], string> = {
  owner: 'Everything, including team, billing and payment setup.',
  admin: 'Create events, see registrations and reports, run check-in.',
  finance: 'See registrations, reports and payments, and confirm transfers.',
  checkin: 'Scan and search tickets at the events you pick. Nothing else.',
  viewer: 'See registrations and reports. Cannot change anything.',
};

export type Permission =
  | 'events.write'
  | 'registrations.read'
  | 'registrations.write'
  | 'checkin'
  | 'reports.read'
  | 'payments.read'
  | 'payments.manage'
  | 'settings.manage'
  | 'hierarchy.manage'
  | 'communications.manage'
  | 'team.read'
  | 'team.manage';

const matrix: Record<Permission, readonly (typeof ROLES)[number][]> = {
  'events.write': ['owner', 'admin'],
  'registrations.read': ['owner', 'admin', 'finance', 'viewer'],
  'registrations.write': ['owner', 'admin'],
  checkin: ['owner', 'admin', 'checkin'],
  'reports.read': ['owner', 'admin', 'finance', 'viewer'],
  'payments.read': ['owner', 'admin', 'finance'],
  'payments.manage': ['owner', 'admin', 'finance'],
  'settings.manage': ['owner'],
  'hierarchy.manage': ['owner', 'admin'],
  'communications.manage': ['owner', 'admin'],
  'team.read': ['owner', 'admin'],
  'team.manage': ['owner'],
};

export const normaliseRole = (role: Role): (typeof ROLES)[number] => (role === 'staff' ? 'checkin' : role);

export function can(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return matrix[permission].includes(normaliseRole(role));
}

/** The rows of the "what each role can do" table on the Team screen. */
export const PERMISSION_TABLE: { label: string; permission: Permission }[] = [
  { label: 'Create and edit events', permission: 'events.write' },
  { label: 'See registrations', permission: 'registrations.read' },
  { label: 'Scan and search at events', permission: 'checkin' },
  { label: 'See reports', permission: 'reports.read' },
  { label: 'Payments and confirming transfers', permission: 'payments.manage' },
  { label: 'Bank details, team and billing', permission: 'team.manage' },
];

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter an email, like name@church.org.')),
  role: roleSchema.exclude(['owner']),
  /** Check-in staff only: the events they can scan at. Empty means all events. */
  eventIds: z.array(z.string().uuid()).max(100).default([]),
});

export type InviteInput = z.infer<typeof inviteSchema>;

export type TeamMember = {
  userId: string;
  name: string;
  email: string;
  role: (typeof ROLES)[number];
  status: 'accepted' | 'invited';
  inviteId?: string;
  isYou: boolean;
};

export type InviteInfo = { organisation: string; role: (typeof ROLES)[number]; email: string; invitedBy: string; hasAccount: boolean };
