export type RegistrationStatus = 'confirmed' | 'pending_transfer' | 'payment_failed' | 'cancelled';

export type RegistrationRow = {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  church: string;
  zone: string;
  district: string;
  ticketType: string;
  status: RegistrationStatus;
  isLeader: boolean;
  /** How many people were registered together, when this person led a group of more than one. */
  groupSize: number;
  groupId: string | null;
  amountKobo: number;
  reference: string | null;
  answers: Record<string, string>;
  registeredAt: string;
  checkedInAt: string | null;
};

export type RegistrationsPage = {
  rows: RegistrationRow[];
  page: number;
  pageSize: number;
  /** Counts for the filter tabs, ignoring the search box. */
  counts: { all: number; confirmed: number; pending: number; cancelled: number };
  eventTitle: string;
};

export type PaymentsSummary = {
  collectedKobo: number;
  collectedCount: number;
  pendingKobo: number;
  pendingCount: number;
  cancelledKobo: number;
  cancelledCount: number;
};

export type PaymentRow = RegistrationRow & { eventTitle: string };

export type PaymentsDto = {
  summary: PaymentsSummary;
  /** Bank transfers waiting to be confirmed, oldest first. */
  waiting: PaymentRow[];
  /** Every payment for the event, newest first, filtered by `status` when asked. */
  all: PaymentRow[];
  counts: { all: number; paid: number; pending: number; failed: number; cancelled: number };
};
