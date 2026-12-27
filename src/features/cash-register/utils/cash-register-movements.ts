import type {
  PaymentListItemOutput,
  PaymentMethod,
  SaleSummaryOutput,
} from "@/features/sales";
import type {
  CashRegisterMovement,
  CashRegisterMovementKind,
  CashRegisterSummary,
} from "@/features/cash-register/types/cash-register.type";
import { parseApiDate } from "@/shared/utils/date";

/** An initial payment is saved in the same transaction as its sale. */
const SAME_TRANSACTION_TOLERANCE_MILLISECONDS = 1_000;

const MOVEMENT_KIND_LABELS: Record<CashRegisterMovementKind, string> = {
  CASH_SALE: "Contado",
  INITIAL_PAYMENT: "Abono inicial",
  INSTALLMENT_PAYMENT: "Abono",
  NO_PAYMENT_SALE: "A plazos sin abono",
};

export function getCashRegisterMovementKindLabel(
  kind: CashRegisterMovementKind,
): string {
  return MOVEMENT_KIND_LABELS[kind];
}

/** Sort/search timestamp; a missing or invalid date counts as 0 (last). */
export function getCashRegisterMovementTimestamp(
  movement: Pick<CashRegisterMovement, "occurredAt">,
): number {
  return parseApiDate(movement.occurredAt)?.getTime() ?? 0;
}

function getTimestamp(value: string | null): number | null {
  return parseApiDate(value)?.getTime() ?? null;
}

function isCreatedWithSale(
  payment: PaymentListItemOutput,
  sale: SaleSummaryOutput,
): boolean {
  const paymentTime = getTimestamp(payment.createdAt);
  const saleTime = getTimestamp(sale.createdAt);

  return (
    paymentTime !== null &&
    saleTime !== null &&
    Math.abs(paymentTime - saleTime) <= SAME_TRANSACTION_TOLERANCE_MILLISECONDS
  );
}

function getPaymentKind(
  payment: PaymentListItemOutput,
  sale: SaleSummaryOutput | undefined,
): CashRegisterMovementKind {
  if (!sale) {
    return "INSTALLMENT_PAYMENT";
  }

  if (sale.paymentType === "CASH") {
    return "CASH_SALE";
  }

  return isCreatedWithSale(payment, sale)
    ? "INITIAL_PAYMENT"
    : "INSTALLMENT_PAYMENT";
}

function compareMovementsNewestFirst(
  first: CashRegisterMovement,
  second: CashRegisterMovement,
): number {
  const timeDifference =
    getCashRegisterMovementTimestamp(second) -
    getCashRegisterMovementTimestamp(first);

  return timeDifference !== 0
    ? timeDifference
    : second.id.localeCompare(first.id);
}

/**
 * Turns the sales and payments of a shift into its movements, newest first.
 *
 * - Every payment of the register is one movement, so counted movements add
 *   up to `paymentsByMethod` of the backend summary.
 * - An installments sale without payments is listed with amount 0.
 * - Movements of CANCELLED sales are kept for traceability but flagged
 *   `isExcludedFromTotals`, exactly like the backend summary and close.
 * - A payment whose sale is not among the shift's sales is an installment of
 *   a sale from an earlier shift. The backend only cancels a sale while its
 *   own register is open (and one register is open at a time), so that sale
 *   cannot be cancelled: the payment counts.
 */
export function buildCashRegisterMovements(
  sales: SaleSummaryOutput[],
  payments: PaymentListItemOutput[],
): CashRegisterMovement[] {
  const salesById = new Map(sales.map((sale) => [sale.id, sale]));
  const paidSaleIds = new Set(payments.map((payment) => payment.saleId));

  const paymentMovements = payments.map((payment): CashRegisterMovement => {
    const sale = salesById.get(payment.saleId);

    return {
      id: payment.id,
      kind: getPaymentKind(payment, sale),
      saleId: payment.saleId,
      saleNumber: payment.saleNumber,
      occurredAt: payment.createdAt,
      amount: payment.amount,
      method: payment.method,
      isExcludedFromTotals: sale?.status === "CANCELLED",
    };
  });

  const unpaidSaleMovements = sales
    .filter((sale) => !paidSaleIds.has(sale.id))
    .map(
      (sale): CashRegisterMovement => ({
        id: `sale-${sale.id}`,
        kind: "NO_PAYMENT_SALE",
        saleId: sale.id,
        saleNumber: sale.saleNumber,
        occurredAt: sale.createdAt,
        amount: 0,
        method: null,
        isExcludedFromTotals: sale.status === "CANCELLED",
      }),
    );

  return [...paymentMovements, ...unpaidSaleMovements].sort(
    compareMovementsNewestFirst,
  );
}

export type CashRegisterPaymentsByMethod = Record<PaymentMethod, number>;

export type CashRegisterMovementsReconciliation = {
  /** Counted movements added up per method. */
  movementsByMethod: CashRegisterPaymentsByMethod;
  /** `false` when they differ from the backend summary (show its figures). */
  isConsistent: boolean;
};

/** Compares the listed movements with the backend summary, method by method. */
export function reconcileCashRegisterMovements(
  movements: CashRegisterMovement[],
  summary: CashRegisterSummary,
): CashRegisterMovementsReconciliation {
  const movementsByMethod: CashRegisterPaymentsByMethod = {
    CASH: 0,
    CARD: 0,
    TRANSFER: 0,
  };

  for (const movement of movements) {
    if (movement.method && !movement.isExcludedFromTotals) {
      movementsByMethod[movement.method] += movement.amount;
    }
  }

  const paymentMethods = Object.keys(movementsByMethod) as PaymentMethod[];

  return {
    movementsByMethod,
    isConsistent: paymentMethods.every(
      (method) => movementsByMethod[method] === summary.paymentsByMethod[method],
    ),
  };
}
