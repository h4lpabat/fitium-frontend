import { Plus, X } from "lucide-react";
import { useRef, useState, type RefObject } from "react";

import {
  CustomerFormDialog,
  getCustomerInitials,
  type Customer,
} from "@/features/customers";
import { Button } from "@/shared/ui/atoms/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/atoms/card";

import { getCustomerContact, getSaleCustomerDisplayName } from "../utils/sale-customer";
import { SaleCustomerSearch } from "./sale-customer-search";

type SaleCustomerPickerProps = {
  selectedCustomer: Customer | null;
  onSelectCustomer: (customer: Customer | null) => void;
  /** The sale has a plan: the membership is created for this customer. */
  isRequired: boolean;
  error?: string;
  isReadOnly: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
};

/** «Cliente» of the charge: search, pick, remove or create one in place. */
function SaleCustomerPicker({
  selectedCustomer,
  onSelectCustomer,
  isRequired,
  error,
  isReadOnly,
  searchInputRef,
}: SaleCustomerPickerProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const newCustomerButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Cliente</CardTitle>
        <CardDescription>
          {isRequired
            ? "Obligatorio: la membresía del plan se crea para este cliente."
            : "Asocia la venta a un cliente o déjala sin cliente si paga de contado."}
        </CardDescription>
        <CardAction>
          <Button
            ref={newCustomerButtonRef}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsCreateDialogOpen(true)}
            disabled={isReadOnly}
          >
            <Plus aria-hidden="true" />
            Nuevo cliente
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        {selectedCustomer ? (
          <div className="flex items-center gap-3 rounded-2xl bg-muted/30 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
              {getCustomerInitials(selectedCustomer)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Cliente seleccionado</p>
              <p className="truncate font-medium">{getSaleCustomerDisplayName(selectedCustomer)}</p>
              <p className="truncate text-xs text-muted-foreground">{getCustomerContact(selectedCustomer)}</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => onSelectCustomer(null)} disabled={isReadOnly}>
              <X aria-hidden="true" />
              Quitar
            </Button>
          </div>
        ) : (
          <SaleCustomerSearch
            onSelectCustomer={onSelectCustomer}
            error={error}
            isReadOnly={isReadOnly}
            searchInputRef={searchInputRef}
          />
        )}
      </CardContent>

      <CustomerFormDialog
        mode="create"
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSaved={onSelectCustomer}
        returnFocusTo={() => newCustomerButtonRef.current}
        fallbackFocus={() => searchInputRef.current}
      />
    </Card>
  );
}

export { SaleCustomerPicker };
