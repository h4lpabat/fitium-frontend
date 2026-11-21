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
} from "@/components/ui";
import type { ProductWithCategoryRow } from "@/types/product.type";

import type { ProductTableMeta } from "./product.features";

function ProductActionsCell({
  product,
  meta,
}: {
  product: ProductWithCategoryRow;
  meta?: ProductTableMeta;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const statusAction = product.isActive
    ? "Desactivar producto"
    : "Activar producto";

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={triggerRef}
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            aria-label={`Acciones para ${product.name}`}
          >
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem
            onSelect={() =>
              meta?.onSelectProduct(product, triggerRef.current)
            }
          >
            <Eye />
            Ver detalle
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => meta?.onEditProduct(product, triggerRef.current)}
          >
            <Pencil />
            Editar producto
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => meta?.onEntryProduct(product, triggerRef.current)}
          >
            <PackagePlus />
            Registrar entrada
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              meta?.onAdjustmentProduct(product, triggerRef.current)
            }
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
            onSelect={() =>
              meta?.onChangeProductStatus(product, triggerRef.current)
            }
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
