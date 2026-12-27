import type { ColumnDef } from "@tanstack/react-table";

import { DenseNameCell } from "@/shared/ui/molecules/dense-name-cell";
import {
  ProductPrice,
  ProductStatusBadge,
  ProductStockBadge,
  ProductStockLine,
} from "@/features/products/components/product-values";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

import { formatDisplayName } from "@/shared/utils/display-text";
import { createListFeatures } from "@/shared/utils/table/list-features";
import { cn } from "@/shared/utils/utils";
import { ProductActionsCell } from "./product-actions-cell";

/**
 * Acciones de fila. Reciben el botón que abre el menú de la fila: los
 * elementos del menú se desmontan al abrir el diálogo, así que el foco vuelve
 * a ese botón al cerrarlo.
 */
export type ProductTableMeta = {
  onSelectProduct: (product: ProductWithCategoryRow, trigger: HTMLElement) => void;
  onEditProduct: (product: ProductWithCategoryRow, trigger: HTMLElement) => void;
  onEntryProduct: (product: ProductWithCategoryRow, trigger: HTMLElement) => void;
  onAdjustmentProduct: (
    product: ProductWithCategoryRow,
    trigger: HTMLElement,
  ) => void;
  onChangeProductStatus: (
    product: ProductWithCategoryRow,
    trigger: HTMLElement,
  ) => void;
  /** Deshabilita cambiar estado mientras la lista se recarga (datos posiblemente viejos). */
  isStatusChangeDisabled?: boolean;
};

export const productFeatures = createListFeatures<ProductTableMeta>();

const productCollator = new Intl.Collator("es", { sensitivity: "base" });

export const productColumns: Array<
  ColumnDef<typeof productFeatures, ProductWithCategoryRow>
> = [
  {
    id: "name",
    accessorKey: "name",
    header: "Producto",
    sortFn: (first, second) =>
      productCollator.compare(first.original.name, second.original.name),
    cell: ({ row, table }) => (
      <DenseNameCell
        renderName={(className) => (
          <button
            type="button"
            className={cn(
              "cursor-pointer text-left max-lg:block max-lg:max-w-full max-lg:truncate",
              className,
            )}
            onClick={(event) =>
              table.options.meta?.onSelectProduct(row.original, event.currentTarget)
            }
          >
            {formatDisplayName(row.original.name)}
          </button>
        )}
        secondary={<ProductStockLine product={row.original} />}
        secondarySlot="row-stock"
      />
    ),
    meta: { cardSlot: "title" },
  },
  {
    id: "category",
    accessorFn: (row) => row.category.name,
    header: "Categoría",
    sortFn: (first, second) =>
      productCollator.compare(
        first.original.category.name,
        second.original.category.name,
      ),
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {formatDisplayName(row.original.category.name)}
      </span>
    ),
    meta: { className: "max-lg:hidden" },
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
      className: "whitespace-nowrap max-lg:hidden",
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
      cardSlot: "highlight",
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
        <ProductStockBadge product={row.original} />
      </div>
    ),
    meta: {
      className: "text-right tabular-nums max-lg:hidden",
      headerClassName: "text-right",
    },
  },
  {
    id: "actions",
    header: "Acciones",
    enableSorting: false,
    cell: ({ row, table }) => (
      <ProductActionsCell product={row.original} meta={table.options.meta} />
    ),
    meta: {
      cardSlot: "actions",
      className: "text-right",
      headerClassName: "text-right",
    },
  },
];
