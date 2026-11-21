import type { ColumnDef, FilterFn } from "@tanstack/react-table";
import { Tag } from "lucide-react";

import type { Category } from "@/api/category.api";
import { CategoryStatusBadge } from "@/components/category-values";

import { CategoryActionsCell } from "./category-actions-cell";
import type { categoryFeatures } from "./category.features";

const categoryCollator = new Intl.Collator("es", { sensitivity: "base" });

function getCategorySearchValue(category: Category) {
  return [category.name, category.status ? "activa" : "inactiva"]
    .join(" ")
    .toLocaleLowerCase("es");
}

export const categoryGlobalFilterFn: FilterFn<
  typeof categoryFeatures,
  Category
> = (row, _columnId, filterValue) => {
  const query = String(filterValue ?? "")
    .trim()
    .toLocaleLowerCase("es");

  if (!query) {
    return true;
  }

  return getCategorySearchValue(row.original).includes(query);
};

const categoryColumns: Array<ColumnDef<typeof categoryFeatures, Category>> = [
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
        <span className="font-medium text-foreground">
          {row.original.name}
        </span>
      </div>
    ),
  },
  {
    id: "status",
    accessorFn: (row) => (row.status ? "Activa" : "Inactiva"),
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => <CategoryStatusBadge status={row.original.status} />,
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row, table }) => (
      <CategoryActionsCell category={row.original} meta={table.options.meta} />
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];

export { categoryColumns };
