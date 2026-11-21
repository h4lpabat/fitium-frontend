import type { ColumnDef, FilterFn } from "@tanstack/react-table";
import { Package } from "lucide-react";

import {
  ProductPrice,
  ProductStatusBadge,
  ProductStockBadge,
} from "@/components/product-values";
import { Badge } from "@/components/ui";
import { getProductSearchValue } from "@/lib/product";
import type { ProductWithCategoryRow } from "@/types/product.type";

import { ProductActionsCell } from "./product-actions-cell";
import type { productFeatures } from "./product.features";

export const productGlobalFilterFn: FilterFn<
  typeof productFeatures,
  ProductWithCategoryRow
> = (row, _columnId, filterValue) => {
  const query = String(filterValue ?? "")
    .trim()
    .toLocaleLowerCase("es");

  if (!query) {
    return true;
  }

  return getProductSearchValue(row.original).includes(query);
};

const productColumns: Array<
  ColumnDef<typeof productFeatures, ProductWithCategoryRow>
> = [
  {
    id: "name",
    accessorKey: "name",
    header: "Producto",
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
          <Package className="size-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <p className="truncate font-medium text-foreground">
            {row.original.name}
          </p>
          <p className="truncate text-xs text-muted-foreground sm:hidden">
            {row.original.category.name}
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "category",
    accessorFn: (row) => row.category.name,
    header: "Categoría",
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className="border-transparent bg-muted/60 text-muted-foreground"
      >
        {row.original.category.name}
      </Badge>
    ),
    meta: {
      className: "hidden sm:table-cell",
      headerClassName: "hidden sm:table-cell",
    },
  },
  {
    id: "status",
    accessorFn: (row) => (row.isActive ? "Activo" : "Inactivo"),
    header: "Estado",
    cell: ({ row }) => (
      <div className="flex justify-start">
        <ProductStatusBadge isActive={row.original.isActive} />
      </div>
    ),
    meta: {
      className: "whitespace-nowrap",
      headerClassName: "whitespace-nowrap",
    },
  },
  {
    id: "price",
    accessorKey: "price",
    header: "Precio",
    cell: ({ row }) => (
      <ProductPrice price={row.original.price} className="font-medium" />
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
  {
    id: "stock",
    accessorKey: "stock",
    header: "Stock",
    cell: ({ row }) => (
      <div className="flex justify-end">
        <ProductStockBadge stock={row.original.stock} />
      </div>
    ),
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row, table }) => {
      return (
        <ProductActionsCell
          product={row.original}
          meta={table.options.meta}
        />
      );
    },
    meta: {
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];

export { productColumns };
