import { Boxes } from "lucide-react";

import { formatUnits } from "@/features/products/utils/product";

type ProductCurrentStockProps = {
  id: string;
  /** Current stock; `null` when no product is selected. */
  stock: number | null;
};

/** Read-only stock in the edit form: it only changes through inventory movements. */
function ProductCurrentStock({ id, stock }: ProductCurrentStockProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm leading-none font-medium">Stock actual</p>
      <p
        id={id}
        className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm font-medium"
      >
        <Boxes className="size-4 text-muted-foreground" aria-hidden="true" />
        {stock !== null ? formatUnits(stock) : "No disponible"}
      </p>
      <p className="text-xs text-muted-foreground">
        El stock no se edita aquí. Para cambiarlo usa una entrada o un
        ajuste de inventario.
      </p>
    </div>
  );
}

export { ProductCurrentStock };
