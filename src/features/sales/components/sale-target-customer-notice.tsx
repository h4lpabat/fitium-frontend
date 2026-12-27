import { TriangleAlert, X } from "lucide-react";

import { getCustomerInitials } from "@/features/customers";
import { Button } from "@/shared/ui/atoms/button";
import { Skeleton } from "@/shared/ui/atoms/skeleton";
import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";

import type { SaleTargetCustomer } from "../hooks/use-sale-target-customer";
import { getCustomerContact, getSaleCustomerDisplayName } from "../utils/sale-customer";

type SaleTargetCustomerNoticeProps = {
  targetCustomer: SaleTargetCustomer;
};

/** Who the sale is for when it was started from a customer, or why it cannot be. */
function SaleTargetCustomerNotice({ targetCustomer }: SaleTargetCustomerNoticeProps) {
  const { customer, status, isRetrying, retry, removeCustomer } = targetCustomer;

  if (status === "none") return null;

  if (status === "loading") {
    return (
      <div role="status" aria-label="Cargando el cliente de la venta">
        <Skeleton className="h-18 w-full rounded-2xl" />
      </div>
    );
  }

  if (status === "ready" && customer) {
    const displayName = getSaleCustomerDisplayName(customer);

    return (
      <section
        aria-label="Cliente de la venta"
        className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
      >
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
        >
          {getCustomerInitials(customer)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Venta para</p>
          <p className="font-medium wrap-anywhere">{displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{getCustomerContact(customer)}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Quitar a ${displayName} de la venta`}
          onClick={removeCustomer}
        >
          <X aria-hidden="true" />
          Quitar
        </Button>
      </section>
    );
  }

  return (
    <Alert variant="warning">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>
        {customer
          ? `${getSaleCustomerDisplayName(customer)} está en estado inactivo`
          : "No pudimos cargar el cliente de la venta"}
      </AlertTitle>
      <AlertDescription className="space-y-3">
        <p>
          {customer
            ? "Para venderle, primero actívalo en Clientes. También puedes seguir y elegir otro cliente al cobrar."
            : "Inténtalo de nuevo, o sigue y elige el cliente al cobrar."}
        </p>
        <div className="flex flex-wrap gap-2">
          {customer ? null : (
            <RetryButton onRetry={retry} isRetrying={isRetrying} loadingMessage="Cargando el cliente…" />
          )}
          <Button type="button" variant="outline" onClick={removeCustomer}>
            Seguir sin este cliente
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

export { SaleTargetCustomerNotice };
