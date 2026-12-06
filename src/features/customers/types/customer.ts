export type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: boolean;
};

/** Row actions; they receive the pressed button to return focus to it. */
export type CustomerTableMeta = {
  onEdit: (customer: Customer, trigger: HTMLElement) => void;
  onToggleStatus: (customer: Customer, trigger: HTMLElement) => void;
  /** Blocks status changes while the list refreshes (row status may be stale). */
  isStatusChangeDisabled: boolean;
};
