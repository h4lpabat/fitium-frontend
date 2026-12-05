import type { ColumnDef } from "@tanstack/react-table";
import { Tag } from "lucide-react";

import type { Category } from "@/features/categories/api/category.api";
import { CategoryStatusBadge } from "./category-values";
import { EditStatusRowActions } from "@/components/data-table/edit-status-row-actions";
import { EntityNameCell } from "@/components/data-table/entity-name-cell";

import { createListFeatures } from "@/columns/list-features";

/** Acciones de fila; reciben el botón pulsado para devolverle el foco. */
export type CategoryTableMeta = {
  onEdit: (category: Category, trigger: HTMLElement) => void;
  onToggleStatus: (category: Category, trigger: HTMLElement) => void;
};

export const categoryFeatures = createListFeatures<CategoryTableMeta>();

const categoryCollator = new Intl.Collator("es", { sensitivity: "base" });

/**
 * Texto en el que busca la tabla (por inicio de palabra): el nombre y el
 * estado, así «inac» encuentra las inactivas y «activa» no las incluye.
 */
export function getCategorySearchText(category: Category) {
  return `${category.name} ${category.status ? "activa" : "inactiva"}`;
}

export const categoryColumns: Array<
  ColumnDef<typeof categoryFeatures, Category>
> = [
  {
    id: "name",
    accessorKey: "name",
    header: "Nombre",
    sortFn: (first, second) =>
      categoryCollator.compare(first.original.name, second.original.name),
    cell: ({ row }) => <EntityNameCell icon={Tag} name={row.original.name} />,
  },
  {
    id: "status",
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => <CategoryStatusBadge status={row.original.status} />,
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row, table }) => (
      <EditStatusRowActions
        name={row.original.name}
        active={row.original.status}
        onEdit={(trigger) => table.options.meta?.onEdit(row.original, trigger)}
        onToggleStatus={(trigger) =>
          table.options.meta?.onToggleStatus(row.original, trigger)
        }
      />
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];
