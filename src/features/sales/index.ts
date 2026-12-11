// Public API of the sales feature: the only entry point other features may import.
export {
  canSaleReceivePayment,
  getRegisterPaymentPath,
} from "./utils/sale-payment";
export { registerSaleSessionGuard } from "./store/sale-session-guard";
