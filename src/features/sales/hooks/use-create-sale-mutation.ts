import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuthStore } from "@/features/auth";
import { isSessionExpiredError, isUncertainWriteError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { getBusinessCalendarDay } from "@/shared/utils/calendar-day";
import { formatCurrency } from "@/shared/utils/format";
import { createUniqueId } from "@/shared/utils/create-unique-id";

import {
  createSale,
  getCreateSaleErrorMessage,
  isCatalogChangedSaleError,
  type CreateSaleRequest,
} from "../api/create-sale.api";
import {
  isInvalidCreatedSaleResponseError,
  type CreatedSaleOutput,
} from "../api/create-sale-response";
import { resetSaleDraftIfSent, useSaleDraftStore } from "../store/sale-draft-store";
import { getRequestSignature } from "../utils/sale-request-signature";
import { checkUncertainSale, readKnownSaleIds } from "./check-uncertain-sale";
import { SALE_AFFECTED_KEYS } from "./sale-affected-keys";
import { CREATE_SALE_MUTATION_KEY, getSaleAttemptStore } from "./sale-attempt-store";

/** Shown when the day's sales could not be read before sending. */
export const SALE_SNAPSHOT_FAILED_MESSAGE =
  "No pudimos consultar las ventas del día antes de registrar esta, así que no se registró nada. Revisa tu conexión e inténtalo de nuevo.";

function getSuccessDescription(createdSale: CreatedSaleOutput): string {
  return createdSale.pendingBalance > 0
    ? `Total ${formatCurrency(createdSale.total)} · Saldo pendiente ${formatCurrency(createdSale.pendingBalance)}.`
    : `Total ${formatCurrency(createdSale.total)} cobrado.`;
}

/** Shown when the server answered with a sale that existed before sending. */
export const REPLAYED_SALE_MESSAGE = "Esta venta ya estaba registrada";

/**
 * The answer is a sale already listed before sending. The key is only
 * reused for the same request of the same attempt, so it is THIS sale, saved
 * by an earlier send: registered, never to be sent again.
 */
class ReplayedSaleError extends Error {
  readonly saleId: string;

  constructor(saleId: string) {
    super(REPLAYED_SALE_MESSAGE);
    this.name = "ReplayedSaleError";
    this.saleId = saleId;
  }
}

/**
 * Key of this charge: a re-send of a sale proved missing («not registered»)
 * with exactly the same content keeps the key of that attempt, so if it was
 * saved after all the server answers with it instead of a second sale. Only
 * the content decides (picking the same customer again keeps the key). The
 * «not registered» record is forgotten when the cashier leaves the charge
 * screen, so a later identical sale gets a new key.
 */
function getAttemptIdempotencyKey(request: CreateSaleRequest): string {
  const previousRecord = getSaleAttemptStore().getRecord();

  if (
    previousRecord?.status === "not-registered" &&
    getRequestSignature(previousRecord.attempt.request) === getRequestSignature(request)
  ) {
    return previousRecord.attempt.idempotencyKey;
  }

  return createUniqueId();
}

/**
 * Registers a sale with the attempt's `Idempotency-Key`. Servers without the
 * key would save a re-send twice, so before sending the ids of the day's
 * matching sales are read and kept with the attempt (see
 * `sale-attempt-store`): if the answer is uncertain (timeout, connection
 * lost, gateway error or a malformed 2xx without id) the sale is looked up
 * instead of offered again, and selling stays locked until the outcome is
 * known. An answer with a sale already in that list is a replay, never a new
 * sale. Runs even if the screen that sent it is gone: never navigate from here.
 */
export function useCreateSaleMutation() {
  const queryClient = useQueryClient();
  const attemptStore = getSaleAttemptStore();

  return useToastMutation<CreatedSaleOutput, CreateSaleRequest>({
    mutationKey: CREATE_SALE_MUTATION_KEY,
    mutationFn: async (request) => {
      const calendarDay = getBusinessCalendarDay();
      let knownSaleIds: string[];

      try {
        knownSaleIds = await readKnownSaleIds(request, calendarDay);
      } catch (snapshotError) {
        throw new Error(SALE_SNAPSHOT_FAILED_MESSAGE, { cause: snapshotError });
      }

      const idempotencyKey = getAttemptIdempotencyKey(request);

      // Stored before sending: a reload mid-request finds it and stays locked.
      attemptStore.setRecord({
        status: "sending",
        attempt: {
          idempotencyKey,
          request,
          knownSaleIds,
          userId: useAuthStore.getState().user?.id ?? null,
          sentAtMilliseconds: Date.now(),
          calendarDay,
          draftId: useSaleDraftStore.getState().draftId,
        },
      });

      const createdSale = await createSale(request, idempotencyKey);

      // Defense in depth: never report an old sale as the one just made.
      if (knownSaleIds.includes(createdSale.id)) {
        throw new ReplayedSaleError(createdSale.id);
      }

      return createdSale;
    },
    invalidateKeys: SALE_AFFECTED_KEYS,
    successToast: (createdSale) => ({
      title: "Venta registrada",
      description: getSuccessDescription(createdSale),
    }),
    errorDisplay: "inline",
    getErrorMessage: getCreateSaleErrorMessage,
    onSuccess: () => {
      const sentDraftId = attemptStore.getRecord()?.attempt.draftId;
      attemptStore.setRecord(null);
      resetSaleDraftIfSent(sentDraftId);
    },
    onError: (error) => {
      const pendingAttempt = attemptStore.getRecord()?.attempt;

      if (pendingAttempt && error instanceof ReplayedSaleError) {
        resetSaleDraftIfSent(pendingAttempt.draftId);
        for (const queryKey of SALE_AFFECTED_KEYS) {
          void queryClient.invalidateQueries({ queryKey });
        }
        attemptStore.setRecord({ status: "registered", attempt: pendingAttempt, saleId: error.saleId });
        toast.info(REPLAYED_SALE_MESSAGE, {
          description: "Se guardó en un envío anterior. No la vuelvas a cobrar.",
        });
        return;
      }

      if (pendingAttempt && isInvalidCreatedSaleResponseError(error)) {
        // A 2xx: the sale exists. Never offer to send it again.
        resetSaleDraftIfSent(pendingAttempt.draftId);
        for (const queryKey of SALE_AFFECTED_KEYS) {
          void queryClient.invalidateQueries({ queryKey });
        }
        if (error.saleId) {
          attemptStore.setRecord({
            status: "registered",
            attempt: pendingAttempt,
            saleId: error.saleId,
          });
        } else {
          void checkUncertainSale(queryClient, { ...pendingAttempt, isAcknowledged: true });
        }
        return;
      }

      if (pendingAttempt && isUncertainWriteError(error)) {
        // Every key was already invalidated; the check reads the sales.
        void checkUncertainSale(queryClient, pendingAttempt);
        return;
      }

      // Any other error is a definite answer: nothing was saved.
      attemptStore.setRecord(null);
      if (isSessionExpiredError(error)) {
        return;
      }

      if (isCatalogChangedSaleError(error)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
        void queryClient.invalidateQueries({ queryKey: queryKeys.plans.all });
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.cashRegisters.open() });
    },
  });
}
