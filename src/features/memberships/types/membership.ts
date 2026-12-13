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
  customerPhone: string | null;
  planName: string;
  startDate: string;
  endDate: string;
};

export type ExpiringRange = 3 | 7 | 15 | 30;

/**
 * Server-side filter of `GET /memberships`. `ACTIVE` is the backend's
 * effective status for today in Bogota (ACTIVE and `endDate` after today).
 * `activeOn` (`YYYY-MM-DD`) keeps the memberships covering that calendar day
 * (`startDate <= activeOn < endDate`), excluding cancelled ones.
 */
export type MembershipDirectoryFilters = {
  status?: "ACTIVE";
  activeOn?: string;
};
