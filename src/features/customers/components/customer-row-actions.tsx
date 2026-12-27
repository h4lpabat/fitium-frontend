import { Ban, CheckCircle2, Ellipsis, History, Pencil, Plus } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";

import { getNewSalePath } from "@/features/sales";
import type { Customer } from "@/features/customers/types/customer";
import {
  getCustomerDetailPath,
  getCustomerDisplayName,
} from "@/features/customers/utils/customer";
import { Button } from "@/shared/ui/atoms/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/organisms/dropdown-menu";

type CustomerRowActionsProps = {
  customer: Customer;
  /** Receives the pressed button to return focus to it when the dialog closes. */
  onEdit: (trigger: HTMLElement) => void;
  onToggleStatus: (trigger: HTMLElement) => void;
  statusChangeDisabled?: boolean;
};

/**
 * Edit at hand on wide screens and the rest in a menu. On narrow ones the row
 * itself opens the customer, so only the menu is shown.
 */
function CustomerRowActions({
  customer,
  onEdit,
  onToggleStatus,
  statusChangeDisabled = false,
}: CustomerRowActionsProps) {
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const name = getCustomerDisplayName(customer);

  // The menu option is gone when the dialog closes: the focus goes to «⋯».
  const runFromMenu = (action: (trigger: HTMLElement) => void) => () => {
    if (menuButtonRef.current) action(menuButtonRef.current);
  };

  return (
    <div className="relative z-10 flex justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground group-focus-within/row:opacity-100 group-hover/row:opacity-100 max-lg:hidden [@media(hover:hover)_and_(not_(any-pointer:coarse))]:opacity-0"
        aria-label={`Editar ${name}`}
        onClick={(event) => onEdit(event.currentTarget)}
      >
        <Pencil aria-hidden="true" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={menuButtonRef}
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label={`Más acciones para ${name}`}
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link to={getCustomerDetailPath(customer.id)}>
              <History aria-hidden="true" />
              Ver historial
            </Link>
          </DropdownMenuItem>
          {customer.status ? (
            <DropdownMenuItem asChild>
              <Link to={getNewSalePath(customer.id)}>
                <Plus aria-hidden="true" />
                Nueva venta
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={runFromMenu(onEdit)}>
            <Pencil aria-hidden="true" />
            Editar datos
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant={customer.status ? "destructive" : "default"}
            disabled={statusChangeDisabled}
            onSelect={runFromMenu(onToggleStatus)}
          >
            {customer.status ? <Ban aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
            {customer.status ? "Desactivar" : "Activar"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export { CustomerRowActions, type CustomerRowActionsProps };
