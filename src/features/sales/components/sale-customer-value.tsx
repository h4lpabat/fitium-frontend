import { Link } from "react-router-dom";

import { getCustomerFullName, useCustomerByIdQuery } from "@/features/customers";

type SaleCustomerValueProps = {
  customerId: string | null;
};

function MutedText({ text }: { text: string }) {
  return <span className="text-muted-foreground">{text}</span>;
}

/**
 * Customer of the sale as a link to their page. Known data stays visible when
 * a later refresh fails; a request paused without network is not shown as
 * loading forever.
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
        {getCustomerFullName(customer)}
      </Link>
    );
  }

  if (customerQuery.isPending && customerQuery.fetchStatus === "fetching") {
    return <MutedText text="Cargando cliente…" />;
  }

  return <MutedText text="Cliente no disponible" />;
}

export { SaleCustomerValue };
