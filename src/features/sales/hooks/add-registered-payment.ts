import type { RegisterPaymentOutput } from "../api/register-payment-response";
import type { SaleDetailOutput } from "../api/sale-response";

/**
 * Same-shape update of a cached sale detail: the new payment and the balance
 * and status the server returned. The answer's `sale` is a partial header, so
 * it is never stored as a sale by itself.
 */
export function addRegisteredPayment(
  saleDetail: SaleDetailOutput,
  { payment, sale }: RegisterPaymentOutput,
): SaleDetailOutput {
  const updatedHeader = {
    ...saleDetail,
    total: sale.total,
    pendingBalance: sale.pendingBalance,
    status: sale.status,
  };

  // A refetch that landed first may already list it.
  if (saleDetail.payments.some((cachedPayment) => cachedPayment.id === payment.id)) {
    return updatedHeader;
  }

  return {
    ...updatedHeader,
    payments: [
      ...saleDetail.payments,
      {
        id: payment.id,
        cashRegisterId: payment.cashRegisterId,
        userId: payment.userId,
        amount: payment.amount,
        method: payment.method,
        createdAt: payment.createdAt,
      },
    ],
  };
}
