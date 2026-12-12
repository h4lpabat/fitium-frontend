import { ChevronRight, Search, TriangleAlert } from "lucide-react";
import { useMemo, useState, type RefObject } from "react";

import {
  getCustomerErrorMessage,
  getCustomerFullName,
  getCustomerInitials,
  useCustomersQuery,
  type Customer,
} from "@/features/customers";
import { Button } from "@/shared/ui/atoms/button";
import { Input } from "@/shared/ui/atoms/input";
import { Skeleton } from "@/shared/ui/atoms/skeleton";
import { FormField } from "@/shared/ui/molecules/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";
import { matchesSearch } from "@/shared/utils/table/search-filter";

import { getCustomerContact, getSaleCustomerDisplayName } from "../utils/sale-customer";

const CUSTOMER_RESULTS_LIMIT = 6;
const customerNameCollator = new Intl.Collator("es", { sensitivity: "base" });

function getCustomerSearchText(customer: Customer): string {
  return [getCustomerFullName(customer), customer.email ?? "", customer.phone ?? ""].join(" ");
}

type SaleCustomerSearchProps = {
  onSelectCustomer: (customer: Customer) => void;
  error?: string;
  isReadOnly: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
};

/**
 * Search among ACTIVE customers (the server refuses to sell to an inactive
 * one, `SALE_CUSTOMER_INACTIVE`), with loading, error, empty and no-match states.
 */
function SaleCustomerSearch({ onSelectCustomer, error, isReadOnly, searchInputRef }: SaleCustomerSearchProps) {
  const customersQuery = useCustomersQuery();
  const [search, setSearch] = useState("");
  const trimmedSearch = search.trim();
  const activeCustomers = useMemo(
    () =>
      (customersQuery.data ?? [])
        .filter((customer) => customer.status)
        .sort((first, second) =>
          customerNameCollator.compare(getCustomerFullName(first), getCustomerFullName(second)),
        ),
    [customersQuery.data],
  );
  const matchingCustomers = useMemo(
    () =>
      activeCustomers
        .filter((customer) => matchesSearch(getCustomerSearchText(customer), trimmedSearch))
        .slice(0, CUSTOMER_RESULTS_LIMIT),
    [activeCustomers, trimmedSearch],
  );

  return (
    <div className="space-y-4">
      <FormField
        id="sale-customer-search"
        label="Buscar cliente"
        icon={Search}
        error={error}
        help="Escribe el nombre, el correo o el celular."
      >
        {(fieldControl) => (
          <Input
            {...fieldControl}
            ref={searchInputRef}
            type="search"
            value={search}
            onChange={(changeEvent) => setSearch(changeEvent.target.value)}
            onKeyDown={(keyEvent) => {
              // Enter here only searches: it must not register the sale.
              if (keyEvent.key === "Enter") keyEvent.preventDefault();
            }}
            placeholder="Ej. Juan Pérez o 300 123 4567"
            autoComplete="off"
            readOnly={isReadOnly}
          />
        )}
      </FormField>

      {customersQuery.isPending ? (
        <div role="status" aria-label="Cargando clientes" className="space-y-2">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : customersQuery.isError ? (
        <Alert variant="warning">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>No pudimos cargar los clientes</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{getCustomerErrorMessage(customersQuery.error, "Revisa tu conexión e inténtalo de nuevo.")}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void customersQuery.refetch()} disabled={customersQuery.isFetching}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : matchingCustomers.length === 0 ? (
        <p className="rounded-xl bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          {activeCustomers.length === 0
            ? "Aún no hay clientes activos. Crea uno con «Nuevo cliente»."
            : `No encontramos clientes con «${trimmedSearch}». Puedes crear uno nuevo.`}
        </p>
      ) : (
        <ul aria-label="Clientes encontrados" className="space-y-1">
          {matchingCustomers.map((customer) => {
            const displayName = getSaleCustomerDisplayName(customer);

            return (
              <li key={customer.id}>
                <button
                  type="button"
                  onClick={() => onSelectCustomer(customer)}
                  disabled={isReadOnly}
                  aria-label={`Seleccionar a ${displayName}`}
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {getCustomerInitials(customer)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{displayName}</span>
                    <span className="block truncate text-xs text-muted-foreground">{getCustomerContact(customer)}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export { SaleCustomerSearch };
