import { Ban, CheckCircle2, History, Pencil } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { cn } from "@/shared/utils/utils";
import type { Customer } from "@/features/customers/types/customer";
import { getCustomerFullName } from "@/features/customers/utils/customer";

type CustomerRowActionsProps = {
  customer: Customer;
  /** Recibe el botón pulsado para devolverle el foco al cerrar el diálogo. */
  onEdit: (trigger: HTMLElement) => void;
  onToggleStatus: (trigger: HTMLElement) => void;
  statusChangeDisabled?: boolean;
};

/** Acciones por fila de cliente: historial, editar y activar/desactivar. */
function CustomerRowActions({
  customer,
  onEdit,
  onToggleStatus,
  statusChangeDisabled = false,
}: CustomerRowActionsProps) {
  const name = getCustomerFullName(customer);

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

      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={`Editar ${name}`}
        onClick={(event) => onEdit(event.currentTarget)}
      >
        <Pencil aria-hidden="true" />
      </Button>

      <Button
        variant="ghost"
        size="icon-sm"
        className={cn(
          "rounded-full text-muted-foreground",
          customer.status
            ? "hover:bg-destructive/10 hover:text-destructive"
            : "hover:bg-success/10 hover:text-success",
          statusChangeDisabled && "cursor-not-allowed opacity-50",
        )}
        aria-label={customer.status ? `Desactivar ${name}` : `Activar ${name}`}
        aria-disabled={statusChangeDisabled || undefined}
        onClick={(event) => {
          if (statusChangeDisabled) return;
          onToggleStatus(event.currentTarget);
        }}
      >
        {customer.status ? (
          <Ban aria-hidden="true" />
        ) : (
          <CheckCircle2 aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}

export { CustomerRowActions, type CustomerRowActionsProps };
