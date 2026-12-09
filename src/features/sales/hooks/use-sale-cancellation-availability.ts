import { useOpenCashRegisterQuery } from "@/features/cash-register";

import type { SaleDetailOutput } from "../api/sale-response";
import {
  getSaleCancellationAvailability,
  type SaleCancellationAvailability,
} from "../utils/sale-cancellation";

type SaleCancellationAvailabilityResult = {
  availability: SaleCancellationAvailability;
  /** Asks again for the open register (after a failed check). */
  checkAgain: () => Promise<unknown>;
  isCheckingAgain: boolean;
};

/**
 * Can this sale be cancelled now? Reads the open register (cache shared with
 * the cash-register screens); a cancelled sale never asks for it. A failed
 * refetch keeps answering from the last known register.
 */
export function useSaleCancellationAvailability(
  sale: Pick<SaleDetailOutput, "status" | "cashRegisterId">,
): SaleCancellationAvailabilityResult {
  const isAlreadyCancelled = sale.status === "CANCELLED";
  const openRegisterQuery = useOpenCashRegisterQuery({
    enabled: !isAlreadyCancelled,
  });
  const hasOpenRegisterAnswer = openRegisterQuery.data !== undefined;

  const availability = getSaleCancellationAvailability(sale, {
    isChecking: openRegisterQuery.isPending,
    hasCheckFailed: openRegisterQuery.isError,
    openRegisterId: hasOpenRegisterAnswer
      ? (openRegisterQuery.data?.id ?? null)
      : undefined,
  });

  return {
    availability,
    checkAgain: () => openRegisterQuery.refetch(),
    isCheckingAgain: openRegisterQuery.isFetching,
  };
}
