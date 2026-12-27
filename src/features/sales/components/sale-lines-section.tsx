import { ReceiptText } from "lucide-react";

import {
  EmptyState,
  MoneyAmount,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";
import { formatDisplayName } from "@/shared/utils/display-text";

import type { SaleItemOutput } from "../api/sale-response";

type SaleLinesSectionProps = {
  saleItems: SaleItemOutput[];
};

/** Products and plans of the sale with quantity, price and subtotal. */
function SaleLinesSection({ saleItems }: SaleLinesSectionProps) {
  return (
    <section aria-labelledby="sale-lines-heading" className="space-y-3">
      <div className="space-y-1">
        <h2
          id="sale-lines-heading"
          className="text-lg font-semibold tracking-tight"
        >
          Líneas de la venta
        </h2>
        <p className="text-sm text-muted-foreground">
          Productos y planes incluidos en esta venta.
        </p>
      </div>

      {saleItems.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Sin líneas registradas"
          description="Esta venta no tiene productos ni planes asociados."
          compact
        />
      ) : (
        <Table>
          <TableCaption className="sr-only">Líneas de la venta</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Descripción</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {saleItems.map((saleItem) => (
              <TableRow key={saleItem.id}>
                <TableCell cardSlot="title" className="font-medium">
                  {formatDisplayName(saleItem.description)}
                </TableCell>
                <TableCell cardLabel="Cantidad" className="text-right tabular-nums">
                  {saleItem.quantity}
                </TableCell>
                <TableCell cardLabel="Precio" className="text-right">
                  <MoneyAmount amount={saleItem.unitPrice} />
                </TableCell>
                <TableCell cardSlot="highlight" className="text-right font-medium">
                  <MoneyAmount amount={saleItem.subtotal} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

export { SaleLinesSection };
