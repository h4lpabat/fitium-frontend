import type { ColumnDef } from "@tanstack/react-table";

import { createListFeatures } from "@/shared/utils/table/list-features";
import { DenseNameButton } from "@/shared/ui/atoms/dense-name-button";
import { DenseNameCell } from "@/shared/ui/molecules/dense-name-cell";
import { EditStatusRowMenu } from "@/shared/ui/organisms/edit-status-row-menu";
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
    cell: ({ row, table }) => (
      <DenseNameCell
        renderName={(className) => (
          <DenseNameButton
            name={formatDisplayName(row.original.name)}
            onOpen={(trigger) => table.options.meta?.onEdit(row.original, trigger)}
            className={className}
          />
        )}
      />
    ),
    meta: { cardSlot: "title" },
  },
  {
    id: "status",
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => <CategoryStatusBadge status={row.original.status} />,
    // A single line per row: the badge is centered with the name.
    meta: {
      cardSlot: "highlight",
      className: "max-lg:self-center max-lg:pt-0",
    },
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
