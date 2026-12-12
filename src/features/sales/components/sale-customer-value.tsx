import { Link } from "react-router-dom";

import { isCustomerNotFoundError, useCustomerByIdQuery } from "@/features/customers";
import { RetryButton } from "@/shared/ui/molecules/retry-button";

import { getSaleCustomerDisplayName } from "../utils/sale-customer";

type SaleCustomerValueProps = {
  customerId: string | null;
};

function MutedText({ text }: { text: string }) {
  return <span className="text-muted-foreground">{text}</span>;
}

/**
 * Customer of the sale as a link to their page. Known data stays visible when
 * a later refresh fails. A customer that no longer exists (404) is told apart
 * from a failed load (network, server, paused offline), which can be retried.
 */
function SaleCustomerValue({ customerId }: SaleCustomerValueProps) {
  const customerQuery = useCustomerByIdQuery(customerId);

  if (!customerId) {
    return <MutedText text="Sin cliente" />;
  }

  const customer = customerQuery.data;

  if (customer) {
    return (
      <Link
        to={`/clientes/${encodeURIComponent(customer.id)}`}
        className="rounded-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {getSaleCustomerDisplayName(customer)}
      </Link>
    );
  }

  if (customerQuery.isPending && customerQuery.fetchStatus === "fetching") {
    return <MutedText text="Cargando cliente…" />;
  }

  if (isCustomerNotFoundError(customerQuery.error)) {
    return <MutedText text="El cliente ya no existe" />;
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <MutedText text="No pudimos cargar el cliente" />
      <RetryButton
        size="sm"
        variant="outline"
        aria-label="Reintentar cargar el cliente"
        onRetry={() => customerQuery.refetch()}
        isRetrying={customerQuery.isFetching}
        loadingMessage="Cargando cliente…"
      />
    </span>
  );
}

export { SaleCustomerValue };
