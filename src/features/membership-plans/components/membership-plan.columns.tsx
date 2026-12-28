import type { ColumnDef } from "@tanstack/react-table";

import { formatDisplayName } from "@/shared/utils/display-text";
import { createListFeatures } from "@/shared/utils/table/list-features";
import { DenseNameButton } from "@/shared/ui/atoms/dense-name-button";
import { DenseNameCell } from "@/shared/ui/molecules/dense-name-cell";
import { EditStatusRowMenu } from "@/shared/ui/organisms/edit-status-row-menu";

import type { MembershipPlan } from "../types/membership-plan";
import { PlanPrice, PlanStatusBadge } from "./plan-values";

/** Acciones de fila; reciben el botón pulsado para devolverle el foco. */
export type PlanTableMeta = {
  onEdit: (plan: MembershipPlan, trigger: HTMLElement) => void;
  onToggleStatus: (plan: MembershipPlan, trigger: HTMLElement) => void;
};

export const planFeatures = createListFeatures<PlanTableMeta>();

const planCollator = new Intl.Collator("es", { sensitivity: "base" });

/**
 * Texto en el que busca la tabla (por inicio de palabra): el nombre y el
 * estado, así «inac» encuentra los inactivos y «activo» no los incluye.
 */
export function getPlanSearchText(plan: MembershipPlan) {
  return `${plan.name} ${plan.status ? "activo" : "inactivo"}`;
}

function formatDuration(plan: MembershipPlan) {
  if (plan.durationMonths) {
    return `${plan.durationMonths} ${plan.durationMonths > 1 ? "meses" : "mes"}`;
  }

  return `${plan.durationDays} ${plan.durationDays > 1 ? "días" : "día"}`;
}

export const planColumns: Array<ColumnDef<typeof planFeatures, MembershipPlan>> =
  [
    {
      id: "name",
      accessorKey: "name",
      header: "Nombre",
      sortFn: (first, second) =>
        planCollator.compare(first.original.name, second.original.name),
      cell: ({ row, table }) => (
        <DenseNameCell
          renderName={(className) => (
            <DenseNameButton
              name={formatDisplayName(row.original.name)}
              onOpen={(trigger) =>
                table.options.meta?.onEdit(row.original, trigger)
              }
              className={className}
            />
          )}
          secondary={`${row.original.status ? "" : "Inactivo · "}${formatDuration(row.original)}`}
          secondarySlot="row-duration"
        />
      ),
      meta: { cardSlot: "title" },
    },
    {
      id: "price",
      accessorKey: "price",
      header: "Precio",
      cell: ({ row }) => (
        <PlanPrice price={row.original.price} className="font-medium" />
      ),
      meta: {
        cardSlot: "highlight",
        className: "text-right",
        headerClassName: "text-right",
      },
    },
    {
      id: "duration",
      accessorFn: (row) => row.durationMonths || row.durationDays,
      header: "Duración",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="font-medium text-foreground">
          {formatDuration(row.original)}
        </span>
      ),
      meta: { className: "max-lg:hidden" },
    },
    {
      id: "status",
      accessorFn: (row) => (row.status ? "Activo" : "Inactivo"),
      header: "Estado",
      enableSorting: false,
      cell: ({ row }) => <PlanStatusBadge status={row.original.status} />,
      meta: { className: "max-lg:hidden" },
    },
    {
      id: "actions",
      header: "Acciones",
      enableSorting: false,
      cell: ({ row, table }) => (
        <EditStatusRowMenu
          name={formatDisplayName(row.original.name)}
          isActive={row.original.status}
          onEdit={(trigger) => table.options.meta?.onEdit(row.original, trigger)}
          onToggleStatus={(trigger) =>
            table.options.meta?.onToggleStatus(row.original, trigger)
          }
        />
      ),
      meta: {
        cardSlot: "actions",
        className: "text-right",
        headerClassName: "text-right",
      },
    },
  ];
