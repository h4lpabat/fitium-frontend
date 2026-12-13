import { History } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { EditStatusRowActions } from "@/shared/ui/molecules/edit-status-row-actions";
import type { Customer } from "@/features/customers/types/customer";
import { getCustomerDisplayName } from "@/features/customers/utils/customer";

type CustomerRowActionsProps = {
  customer: Customer;
  /** Receives the pressed button to return focus to it when the dialog closes. */
  onEdit: (trigger: HTMLElement) => void;
  onToggleStatus: (trigger: HTMLElement) => void;
  statusChangeDisabled?: boolean;
};

/** Customer row actions: history link plus the shared edit/status buttons. */
function CustomerRowActions({
  customer,
  onEdit,
  onToggleStatus,
  statusChangeDisabled = false,
}: CustomerRowActionsProps) {
  const name = getCustomerDisplayName(customer);

  return (
    <div className="flex justify-end gap-1">
      <Button asChild variant="ghost" size="icon-sm" className="rounded-full">
        <Link
          to={`/clientes/${customer.id}`}
          aria-label={`Ver historial de ${name}`}
        >
          <History aria-hidden="true" />
        </Link>
      </Button>

      <EditStatusRowActions
        name={name}
        active={customer.status}
        onEdit={onEdit}
        onToggleStatus={onToggleStatus}
        statusChangeDisabled={statusChangeDisabled}
      />
    </div>
  );
}

export { CustomerRowActions, type CustomerRowActionsProps };
