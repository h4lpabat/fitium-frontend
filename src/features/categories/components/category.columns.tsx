import type { ColumnDef } from "@tanstack/react-table";
import { Tag } from "lucide-react";

import { createListFeatures } from "@/shared/utils/table/list-features";
import { EditStatusRowActions } from "@/shared/ui/molecules/edit-status-row-actions";
import { EntityNameCell } from "@/shared/ui/molecules/entity-name-cell";
import { formatDisplayName } from "@/shared/utils/display-text";
import type {
  Category,
  CategoryTableMeta,
} from "@/features/categories/types/category";

import { CategoryStatusBadge } from "./category-values";

export type { CategoryTableMeta };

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
    cell: ({ row }) => (
      <EntityNameCell icon={Tag} name={formatDisplayName(row.original.name)} />
    ),
    meta: { cardSlot: "title" },
  },
  {
    id: "status",
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => <CategoryStatusBadge status={row.original.status} />,
    meta: { cardSlot: "highlight" },
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row, table }) => (
      <EditStatusRowActions
        name={formatDisplayName(row.original.name)}
        active={row.original.status}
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
