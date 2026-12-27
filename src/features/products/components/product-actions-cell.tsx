import {
  Ban,
  CheckCircle2,
  Ellipsis,
  Eye,
  PackagePlus,
  Pencil,
  SlidersHorizontal,
} from "lucide-react";
import { useRef } from "react";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";
import { RowEditButton } from "@/shared/ui/molecules/row-edit-button";
import { formatDisplayName } from "@/shared/utils/display-text";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

import type { ProductTableMeta } from "./product.columns";

function ProductActionsCell({
  product,
  meta,
}: {
  product: ProductWithCategoryRow;
  meta?: ProductTableMeta;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Cada acción recibe el botón del menú (no el elemento del menú, que se
  // desmonta): es el destino del foco al cerrar el diálogo.
  const run =
    (action?: (product: ProductWithCategoryRow, trigger: HTMLElement) => void) =>
    () => {
      if (triggerRef.current) {
        action?.(product, triggerRef.current);
      }
    };
  const statusAction = product.isActive
    ? "Desactivar producto"
    : "Activar producto";

  return (
    <div className="relative z-10 flex justify-end gap-1">
      <RowEditButton
        label={`Editar ${formatDisplayName(product.name)}`}
        onEdit={(trigger) => meta?.onEditProduct(product, trigger)}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label={`Acciones para ${formatDisplayName(product.name)}`}
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onSelect={run(meta?.onSelectProduct)}
          >
            <Eye />
            Ver detalle
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={run(meta?.onEditProduct)}
          >
            <Pencil />
            Editar producto
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={run(meta?.onEntryProduct)}
          >
            <PackagePlus />
            Registrar entrada
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={run(meta?.onAdjustmentProduct)}
          >
            <SlidersHorizontal />
            Ajustar inventario
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant={product.isActive ? "destructive" : "default"}
            className={
              product.isActive
                ? undefined
                : "text-success focus:bg-success/10 focus:text-success"
            }
            disabled={meta?.isStatusChangeDisabled}
            onSelect={run(meta?.onChangeProductStatus)}
          >
            {product.isActive ? <Ban /> : <CheckCircle2 />}
            {statusAction}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export { ProductActionsCell };
