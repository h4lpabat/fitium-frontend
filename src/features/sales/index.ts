// Public API of the sales feature: the only entry point other features may import.
export {
  canSaleReceivePayment,
  getRegisterPaymentPath,
} from "./utils/sale-payment";
export { getNewSalePath } from "./utils/new-sale-path";
export { registerSaleSessionGuard } from "./store/sale-session-guard";
export {
  getAllSalesWithConsistency,
  type SaleListRangeFilters,
  type SalePagesWalk,
} from "./api/sale.api";
export type { SaleSummaryOutput } from "./api/sale-response";
export { getPayments, type PaymentListFilters } from "./api/payment-list.api";
export type { PaymentListItemOutput } from "./api/payment-list-response";
export type { PaymentMethod } from "./api/register-payment-response";
export { getSalePaymentMethodLabel } from "./utils/sale-detail";
export { formatSaleNumber } from "./utils/sale-number";
