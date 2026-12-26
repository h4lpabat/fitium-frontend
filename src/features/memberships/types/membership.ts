export type MembershipStatus = "ACTIVE" | "EXPIRED" | "CANCELLED";

/** Membresía tal como la devuelve `GET /memberships`. */
export type Membership = {
  id: string;
  customerId: string;
  planId: string;
  saleId: string;
  /** Día de calendario `YYYY-MM-DD` (inclusive). */
  startDate: string;
  /** Día de calendario `YYYY-MM-DD` (exclusivo). */
  endDate: string;
  status: MembershipStatus;
  isCurrent: boolean;
  createdAt: string | null;
};

/** Fila ya resuelta con los nombres de cliente y plan. */
export type MembershipListRow = {
  id: string;
  customerId: string;
  /** Raw stored name, for sorting and filtering. */
  customerName: string;
  /** Name shown on screen, each part formatted on its own. */
  customerDisplayName: string;
  /** False when the membership points to a customer missing from the directory. */
  isCustomerFound: boolean;
  /** Deactivated customers cannot buy a plan until they are reactivated. */
  isCustomerInactive: boolean;
  customerPhone: string | null;
  planName: string;
  startDate: string;
  endDate: string;
};

/** Row of an expired membership. */
export type ExpiredMembershipListRow = MembershipListRow & {
  /** Days since the last day with access; `null` if the date is invalid. */
  daysSinceExpiration: number | null;
};

export type ExpiringRange = 3 | 7 | 15 | 30;

/** Days back from today covered by "Membresías vencidas". */
export type ExpiredRange = 7 | 15 | 30 | 90 | 365;

/**
 * Server-side filter of `GET /memberships`. `ACTIVE` is the backend's
 * effective status for today in Bogota (ACTIVE and `endDate` after today).
 * `activeOn` (`YYYY-MM-DD`) keeps the memberships covering that calendar day
 * (`startDate <= activeOn < endDate`), excluding cancelled ones.
 * `endDateFrom` keeps the ones with `endDate >= endDateFrom`, renewals
 * included, also excluding cancelled ones.
 */
export type MembershipDirectoryFilters = {
  status?: "ACTIVE";
  activeOn?: string;
  endDateFrom?: string;
};
