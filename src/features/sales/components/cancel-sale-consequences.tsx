import { TriangleAlert } from "lucide-react";

import { formatCurrency } from "@/shared/utils/format";

import type { SaleDetailOutput } from "../api/sale-response";
import { getSaleRegisteredPaymentsAmount } from "../utils/sale-detail";

type CancelSaleConsequencesProps = {
  sale: Pick<
    SaleDetailOutput,
    "items" | "memberships" | "payments" | "pendingBalance"
  >;
};

/**
 * What the backend does on cancel (`CancelSaleUseCase`), only the parts that
 * apply to this sale: product lines go back to stock, running memberships are
 * cancelled, payments stay as history but stop counting in the register (no
 * refund is recorded) and the pending balance is no longer collected.
 */
function getCancellationConsequences(
  sale: CancelSaleConsequencesProps["sale"],
): string[] {
  const consequences: string[] = [];
  const hasProductLines = sale.items.some(
    (saleItem) => saleItem.productId !== null,
  );
  const activeMembershipCount = sale.memberships.filter(
    (membership) => membership.status === "ACTIVE",
  ).length;
  const paidAmount = getSaleRegisteredPaymentsAmount(sale.payments);

  if (hasProductLines) {
    consequences.push("Los productos vendidos vuelven al inventario.");
  }
  if (activeMembershipCount === 1) {
    consequences.push(
      "La membresía de esta venta se cancela y el cliente pierde ese acceso.",
    );
  } else if (activeMembershipCount > 1) {
    consequences.push(
      "Las membresías de esta venta se cancelan y el cliente pierde ese acceso.",
    );
  }
  if (paidAmount > 0) {
    consequences.push(
      `Los pagos recibidos (${formatCurrency(paidAmount)}) quedan en el historial, pero dejan de contar en la caja. El sistema no registra una devolución de dinero al cliente.`,
    );
  }
  if (sale.pendingBalance > 0) {
    consequences.push(
      `El saldo pendiente (${formatCurrency(sale.pendingBalance)}) ya no se cobrará.`,
    );
  }
  consequences.push("La anulación no se puede deshacer.");

  return consequences;
}

function CancelSaleConsequences({ sale }: CancelSaleConsequencesProps) {
  return (
    <section
      aria-labelledby="cancel-sale-consequences-heading"
      className="space-y-3 rounded-2xl bg-warning/15 p-5 text-warning-subtle-foreground"
    >
      <div className="flex items-center gap-2">
        <TriangleAlert className="size-4" aria-hidden="true" />
        <h2
          id="cancel-sale-consequences-heading"
          className="text-base font-semibold"
        >
          Qué pasa al anular esta venta
        </h2>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {getCancellationConsequences(sale).map((consequence) => (
          <li key={consequence}>{consequence}</li>
        ))}
      </ul>
    </section>
  );
}

export { CancelSaleConsequences };
