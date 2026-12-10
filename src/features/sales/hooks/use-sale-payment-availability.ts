import { useOpenCashRegisterQuery } from "@/features/cash-register";

import {
  canSaleReceivePayment,
  getSalePaymentAvailability,
  type SalePaymentAvailability,
  type SalePaymentEligibilityFields,
} from "../utils/sale-payment";

type SalePaymentAvailabilityResult = {
  availability: SalePaymentAvailability;
  /** Register a payment would go into now (`null` if none or unknown). */
  openRegisterId: string | null;
  /** Asks again for the open register (after a failed check). */
  checkAgain: () => Promise<unknown>;
  isCheckingAgain: boolean;
};

/**
 * Can a payment be registered on this sale now? Reads the open register
 * (cache shared with the cash-register screens) only for sales that accept
 * payments. A failed refetch keeps answering from the last known register.
 */
export function useSalePaymentAvailability(
  sale: SalePaymentEligibilityFields,
): SalePaymentAvailabilityResult {
  const openRegisterQuery = useOpenCashRegisterQuery({
    enabled: canSaleReceivePayment(sale),
  });
  const hasOpenRegisterAnswer = openRegisterQuery.data !== undefined;

  const availability = getSalePaymentAvailability(sale, {
    isChecking: openRegisterQuery.isPending,
    hasCheckFailed: openRegisterQuery.isError,
    openRegisterId: hasOpenRegisterAnswer
      ? (openRegisterQuery.data?.id ?? null)
      : undefined,
  });

  return {
    availability,
    openRegisterId: openRegisterQuery.data?.id ?? null,
    checkAgain: () => openRegisterQuery.refetch(),
    isCheckingAgain: openRegisterQuery.isFetching,
  };
}
