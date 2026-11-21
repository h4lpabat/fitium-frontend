import type { ColumnDef, FilterFn } from "@tanstack/react-table";
import { Tag } from "lucide-react";

import type { MembershipPlan } from "@/api/membership-plan.api";
import { PlanPrice, PlanStatusBadge } from "@/components/plan-values";

import { MembershipPlanActionsCell } from "./membership-plan-actions-cell";
import type { planFeatures } from "./membership-plan.features";

const categoryCollator = new Intl.Collator("es", { sensitivity: "base" });

function getPlanSearchValue(plan: MembershipPlan) {
  return [plan.name, plan.status ? "activo" : "inactivo"]
    .join(" ")
    .toLocaleLowerCase("es");
}

export const planGlobalFilterFn: FilterFn<
  typeof planFeatures,
  MembershipPlan
> = (row, _columnId, filterValue) => {
  const query = String(filterValue ?? "")
    .trim()
    .toLocaleLowerCase("es");

  if (!query) {
    return true;
  }

  return getPlanSearchValue(row.original).includes(query);
};

const planColumns: Array<ColumnDef<typeof planFeatures, MembershipPlan>> = [
  {
    id: "name",
    accessorKey: "name",
    header: "Nombre",
    sortFn: (first, second) =>
      categoryCollator.compare(first.original.name, second.original.name),
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
          <Tag className="size-4" aria-hidden="true" />
        </div>
        <span className="font-medium text-foreground">{row.original.name}</span>
      </div>
    ),
  },
  {
    id: "price",
    accessorKey: "price",
    header: "Precio",
    cell: ({ row }) => (
      <PlanPrice price={row.original.price} className="font-medium" />
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
  {
    id: "duration",
    accessorFn: (row) =>
      row.durationMonths ? row.durationMonths : row.durationDays,
    header: "Duración",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="font-medium text-foreground">
        {row.original.durationMonths | row.original.durationDays}{" "}
        {row.original.durationMonths
          ? row.original.durationMonths > 1
            ? "meses"
            : "mes"
          : "dias"}
      </span>
    ),
  },
  {
    id: "status",
    accessorFn: (row) => (row.status ? "Activo" : "Inactivo"),
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => <PlanStatusBadge status={row.original.status} />,
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row, table }) => (
      <MembershipPlanActionsCell
        plan={row.original}
        meta={table.options.meta}
      />
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];

export { planColumns };
