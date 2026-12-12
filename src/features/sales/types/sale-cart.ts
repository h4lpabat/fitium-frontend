import type { PaymentMethod } from "../api/register-payment-response";
import type { SelectablePaymentMethod } from "./payment-method";

export type SaleCatalogEntryKind = "product" | "plan";

/** Something sellable on the new sale screen: a product or a membership plan. */
export type SaleCatalogEntry = {
  /** Unique within the catalog: `product:<id>` or `plan:<id>`. */
  id: string;
  /** Id of the product or plan in its own module. */
  sourceId: string;
  name: string;
  /** Price as last read from the server (the server charges its current one). */
  price: number;
  kind: SaleCatalogEntryKind;
  categoryId: string;
  categoryName: string;
  /** Known stock; `null` for plans (no stock). */
  stock: number | null;
  /** Secondary text of the card (stock or plan duration). */
  detail: string;
  /** Text the catalog search looks into. */
  searchText: string;
};

export type SaleCategoryOption = {
  id: string;
  name: string;
};

export type SaleCartLine = {
  entry: SaleCatalogEntry;
  /** Whole units, at least 1 (always 1 for a plan). */
  quantity: number;
};

/** Line of `POST /sales/*`: a product with its quantity or a plan (quantity 1). */
export type SaleCreateLine =
  | { productId: string; quantity: number }
  | { planId: string; quantity: 1 };

/**
 * Body of `POST /sales/cash`. The server computes total and balance. A new
 * sale only takes cash or transfer; `PaymentMethod` (with CARD) is only for
 * attempts stored before card was withdrawn.
 */
export type CreateCashSaleInput<Method extends PaymentMethod = SelectablePaymentMethod> = {
  cashRegisterId: string;
  customerId?: string;
  items: SaleCreateLine[];
  paymentMethod: Method;
};

/** Body of `POST /sales/installments`. The initial payment is optional. */
export type CreateInstallmentsSaleInput<Method extends PaymentMethod = SelectablePaymentMethod> = {
  cashRegisterId: string;
  customerId: string;
  items: SaleCreateLine[];
  initialPayment?: {
    amount: number;
    method: Method;
  };
};
