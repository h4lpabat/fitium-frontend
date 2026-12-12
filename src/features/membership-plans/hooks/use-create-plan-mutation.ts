import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { isUncertainWriteError } from "@/shared/api/http";
import { queryKeys } from "@/shared/api/query-keys";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { formatDisplayName } from "@/shared/utils/display-text";

import {
  createMembershipPlan,
  getMembershipPlans,
  getPlanErrorMessage,
} from "../api/membership-plan.api";
import { PlanResponseContractError } from "../api/membership-plan-response";
import { isPlanNameConflictError } from "../api/plan-api-errors";
import type { MembershipPlan } from "../types/membership-plan";
import {
  checkAttemptInList,
  isSameRequest,
  type AttemptCheckResult,
  type PlanCreateAttempt,
} from "../utils/plan-attempt";
import {
  findPlanByName,
  toCreatePlanRequest,
  type PlanCreateFormValues,
} from "../types/plan-create-form";

export const DUPLICATE_PLAN_NAME_MESSAGE = "Ya existe un plan con este nombre.";
// Honest: a slow server may still save it after our check (no idempotency key).
export const PLAN_NOT_SAVED_MESSAGE =
  "No encontramos el plan en la lista. Puede que no se haya guardado; revisa la lista antes de crearlo de nuevo.";
export const PLAN_LIST_UNAVAILABLE_MESSAGE =
  "No pudimos revisar la lista de planes para evitar duplicados. Revisa tu conexión e inténtalo de nuevo.";
export const PLAN_UNVERIFIED_MESSAGE =
  "No pudimos confirmar si el plan se guardó. Al volver a intentarlo lo comprobaremos primero para no crearlo dos veces.";

/**
 * Outcome of re-reading the list after a write whose result is unknown. The
 * backend has no idempotency key for plans, so the list is the only proof.
 */
type Verification =
  | { status: "idle" }
  | { status: "reading-list" }
  | { status: "checking" }
  | { status: "not-saved" }
  | { status: "list-unavailable" }
  | { status: "unknown"; attempt: PlanCreateAttempt };

type VerificationResult = AttemptCheckResult | "unknown";

const IDLE: Verification = { status: "idle" };

/** Message that replaces the mutation error while in each state (`null` = none). */
const VERIFICATION_MESSAGES: Partial<
  Record<Verification["status"], string | null>
> = {
  "reading-list": null,
  checking: null,
  "not-saved": PLAN_NOT_SAVED_MESSAGE,
  "list-unavailable": PLAN_LIST_UNAVAILABLE_MESSAGE,
  unknown: PLAN_UNVERIFIED_MESSAGE,
};

/** A proxy gave up: the backend may have committed the plan anyway. */
const GATEWAY_FAILURE_STATUSES = new Set([502, 503, 504]);

/**
 * No response, a gateway failure or a 2xx we could not read: the plan may
 * exist. Plan creation has no idempotency key, so the only safe follow-up is
 * re-reading the list (the shared http rule covers gateways only for money).
 */
function isOutcomeUnknown(error: unknown) {
  return (
    isUncertainWriteError(error) ||
    error instanceof PlanResponseContractError ||
    (axios.isAxiosError(error) &&
      GATEWAY_FAILURE_STATUSES.has(error.response?.status ?? 0))
  );
}

type UseCreatePlanMutationOptions = {
  onCreated: () => void;
  /** The name is taken: the dialog shows the message next to the name field. */
  onNameConflict: (message: string) => void;
};

/**
 * Creates a plan avoiding duplicates (the backend does not prevent them):
 * re-reads the list and blocks names already in it, and after an uncertain
 * failure looks for the new plan before allowing a resend. A 409 (not sent by
 * the backend today, see `isPlanNameConflictError`) also goes to the name field.
 */
export function useCreatePlanMutation({
  onCreated,
  onNameConflict,
}: UseCreatePlanMutationOptions) {
  const queryClient = useQueryClient();
  const [verification, setVerification] = useState<Verification>(IDLE);
  // Blocks a second submit in the same tick (state updates are not visible yet).
  const isBusyRef = useRef(false);
  // Set while an uncertain failure is being checked, so `onSettled` does not
  // release the busy flag before the check ends.
  const verificationPendingRef = useRef(false);
  // The last request sent, kept to recognise it in the list if its outcome is unknown.
  const attemptRef = useRef<PlanCreateAttempt | null>(null);

  const mutation = useToastMutation({
    mutationFn: (values: PlanCreateFormValues) =>
      createMembershipPlan(toCreatePlanRequest(values)),
    invalidateKeys: [queryKeys.plans.all],
    successToast: (_createdPlan, { name }) => ({
      title: "Plan creado",
      description: `«${formatDisplayName(name)}» ya está disponible para vender.`,
    }),
    errorDisplay: "inline",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    getErrorMessage: getPlanErrorMessage,
    onSuccess: () => onCreated(),
    onError: (error) => {
      if (isPlanNameConflictError(error)) {
        onNameConflict(DUPLICATE_PLAN_NAME_MESSAGE);
      } else if (isOutcomeUnknown(error) && attemptRef.current) {
        void verifyCreated(attemptRef.current);
      }
    },
    onSettled: () => {
      if (!verificationPendingRef.current) {
        isBusyRef.current = false;
      }
    },
  });

  async function verifyCreated(
    attempt: PlanCreateAttempt,
  ): Promise<VerificationResult> {
    const { name } = attempt.request;
    isBusyRef.current = true;
    verificationPendingRef.current = true;
    setVerification({ status: "checking" });

    let result: VerificationResult;
    try {
      result = checkAttemptInList(await fetchFreshPlans(), attempt);
    } catch {
      result = "unknown";
    }

    verificationPendingRef.current = false;
    isBusyRef.current = false;

    if (result === "created") {
      setVerification(IDLE);
      mutation.reset();
      toast.success("Plan creado", {
        description: `Comprobamos que «${formatDisplayName(name)}» quedó guardado.`,
      });
      onCreated();
    } else if (result === "name-taken") {
      setVerification(IDLE);
      mutation.reset();
      onNameConflict(DUPLICATE_PLAN_NAME_MESSAGE);
    } else {
      setVerification(
        result === "unknown"
          ? { status: "unknown", attempt }
          : { status: "not-saved" },
      );
    }
    return result;
  }

  /** Never trusts the cache: another device may have created plans meanwhile. */
  function fetchFreshPlans() {
    return queryClient.fetchQuery<MembershipPlan[]>({
      queryKey: queryKeys.plans.all,
      queryFn: getMembershipPlans,
      staleTime: 0,
    });
  }

  async function send(values: PlanCreateFormValues) {
    isBusyRef.current = true;
    setVerification({ status: "reading-list" });

    let currentPlans: MembershipPlan[];
    try {
      currentPlans = await fetchFreshPlans();
    } catch {
      isBusyRef.current = false;
      setVerification({ status: "list-unavailable" });
      return;
    }

    if (findPlanByName(currentPlans, values.name)) {
      isBusyRef.current = false;
      setVerification(IDLE);
      onNameConflict(DUPLICATE_PLAN_NAME_MESSAGE);
      return;
    }

    attemptRef.current = {
      request: toCreatePlanRequest(values),
      knownPlanIds: currentPlans.map((plan) => plan.id),
    };
    setVerification(IDLE);
    mutation.mutate(values);
  }

  function submit(values: PlanCreateFormValues) {
    if (isBusyRef.current) {
      return;
    }
    // Edited after an unverified failure: a new attempt (with the duplicate check).
    if (
      verification.status !== "unknown" ||
      !isSameRequest(verification.attempt.request, toCreatePlanRequest(values))
    ) {
      void send(values);
      return;
    }
    // A previous attempt may exist on the server: prove it does not first.
    void verifyCreated(verification.attempt).then((result) => {
      if (result === "not-found") {
        void send(values);
      }
    });
  }

  function reset() {
    setVerification(IDLE);
    mutation.reset();
  }

  const isVerifying = verification.status === "checking";
  const conflictHidden = isPlanNameConflictError(mutation.error);

  const stateMessage = VERIFICATION_MESSAGES[verification.status];
  const errorMessage =
    stateMessage !== undefined
      ? stateMessage
      : conflictHidden
        ? null
        : mutation.errorMessage;

  return {
    submit,
    reset,
    isPending:
      mutation.isPending ||
      isVerifying ||
      verification.status === "reading-list",
    isVerifying,
    errorMessage,
  };
}
