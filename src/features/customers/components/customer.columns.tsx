import type { ColumnDef } from "@tanstack/react-table";
import { Link } from "react-router-dom";

import { createListFeatures } from "@/shared/utils/table/list-features";
import type {
  Customer,
  CustomerTableMeta,
} from "@/features/customers/types/customer";
import {
  getCustomerDetailPath,
  getCustomerDisplayName,
  getCustomerFullName,
} from "@/features/customers/utils/customer";

import { CustomerRowActions } from "./customer-row-actions";
import { CustomerStatusBadge } from "./customer-values";

export type { CustomerTableMeta };

export const customerFeatures = createListFeatures<CustomerTableMeta>();

const customerCollator = new Intl.Collator("es", { sensitivity: "base" });

/**
 * Texto en el que busca la tabla (por inicio de palabra): nombre, apellido,
 * contacto y estado. Añade el celular sin separadores para que «3001234567»
 * encuentre «300 123 4567».
 */
export function getCustomerSearchText(customer: Customer) {
  return [
    customer.firstName,
    customer.lastName,
    customer.email ?? "",
    customer.phone ?? "",
    customer.phone?.replace(/\D/g, "") ?? "",
    customer.status ? "activo" : "inactivo",
  ].join(" ");
}

export const customerColumns: Array<
  ColumnDef<typeof customerFeatures, Customer>
> = [
  {
    id: "name",
    accessorFn: (customer) => getCustomerFullName(customer),
    header: "Cliente",
    sortFn: (first, second) =>
      customerCollator.compare(
        getCustomerFullName(first.original),
        getCustomerFullName(second.original),
      ),
    cell: ({ row }) => (
      <>
        <p className="font-medium text-foreground max-lg:truncate">
          {/* Below `lg` the link covers the row: tapping it opens the customer. */}
          <Link
            to={getCustomerDetailPath(row.original.id)}
            className="underline-offset-4 outline-none hover:underline focus-visible:underline max-lg:after:absolute max-lg:after:inset-0 max-lg:focus-visible:after:ring-2 max-lg:focus-visible:after:ring-ring max-lg:focus-visible:after:ring-inset lg:rounded-sm lg:focus-visible:ring-2 lg:focus-visible:ring-ring"
          >
            {getCustomerDisplayName(row.original)}
          </Link>
        </p>
        <p
          data-slot="row-contact"
          className="truncate text-xs text-muted-foreground lg:hidden"
        >
          {row.original.phone || row.original.email || "Sin datos de contacto"}
        </p>
      </>
    ),
    meta: { cardSlot: "title" },
  },
  {
    id: "email",
    accessorFn: (customer) => customer.email ?? "",
    header: "Correo",
    sortFn: (first, second) =>
      customerCollator.compare(
        first.original.email ?? "",
        second.original.email ?? "",
      ),
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.original.email || "—"}
      </span>
    ),
    meta: { className: "max-lg:hidden" },
  },
  {
    id: "phone",
    accessorFn: (customer) => customer.phone ?? "",
    header: "Celular",
    sortFn: (first, second) =>
      customerCollator.compare(
        first.original.phone ?? "",
        second.original.phone ?? "",
      ),
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.original.phone || "—"}
      </span>
    ),
    meta: { className: "text-right max-lg:hidden", headerClassName: "text-right" },
  },
  {
    id: "status",
    accessorFn: (customer) => (customer.status ? "Activo" : "Inactivo"),
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => <CustomerStatusBadge status={row.original.status} />,
    meta: { cardSlot: "highlight" },
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row, table }) => (
      <CustomerRowActions
        customer={row.original}
        onEdit={(trigger) => table.options.meta?.onEdit(row.original, trigger)}
        onToggleStatus={(trigger) =>
          table.options.meta?.onToggleStatus(row.original, trigger)
        }
        statusChangeDisabled={table.options.meta?.isStatusChangeDisabled}
      />
    ),
    meta: {
      cardSlot: "actions",
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];
