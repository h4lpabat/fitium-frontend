import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import {
  EMPTY_CHARGE_SALE_FORM_VALUES,
  buildCreateSaleRequest,
  createChargeSaleFormSchema,
  getPendingBalance,
  type ChargeSaleFormValues,
} from "../types/charge-sale-form";
import { buildSaleCreateLines } from "../utils/sale-cart";
import type { SaleCartReview } from "../utils/sale-cart-review";
import { getSaleConfirmationPath, type SaleConfirmationState } from "../utils/sale-confirmation";
import { useCreateSaleMutation } from "./use-create-sale-mutation";
import type { SaleAttemptState } from "./use-sale-attempt";
import type { SaleTargetCustomer } from "./use-sale-target-customer";

type UseChargeSaleFormOptions = {
  targetCustomer: SaleTargetCustomer;
  cashRegisterId: string;
  /** Cart with the server's current prices (no pending changes). */
  review: SaleCartReview;
  saleAttempt: SaleAttemptState;
  /** The current prices could not be refreshed: charging waits for a retry. */
  hasCatalogRefreshFailed: boolean;
};

/**
 * Charge form: customer, payment type and method, optional initial payment.
 * Rules are checked when leaving a field and again on each change after
 * that (`onTouched`). Sending is refused while the cart has unreviewed
 * changes, while a previous sale's outcome is unknown, and after success.
 */
export function useChargeSaleForm({
  targetCustomer,
  cashRegisterId,
  review,
  saleAttempt,
  hasCatalogRefreshFailed,
}: UseChargeSaleFormOptions) {
  const navigate = useNavigate();
  const selectedCustomer = targetCustomer.status === "ready" ? targetCustomer.customer : null;
  const selectedCustomerId = selectedCustomer?.id ?? null;
  // There is a customer but they cannot be sold to (or are not known yet):
  // never charge without them silently.
  const isCustomerUnresolved = targetCustomer.status !== "ready" && targetCustomer.status !== "none";
  const customerSearchRef = useRef<HTMLInputElement>(null);
  const hasPlan = review.currentLines.some((line) => line.entry.kind === "plan");
  const total = review.currentTotal;
  const resolver = useMemo(
    () => zodResolver(createChargeSaleFormSchema({ total, hasPlan })),
    [total, hasPlan],
  );
  const form = useForm<ChargeSaleFormValues>({
    resolver,
    defaultValues: {
      ...EMPTY_CHARGE_SALE_FORM_VALUES,
      customerId: selectedCustomerId,
    },
    mode: "onTouched",
  });
  const mutation = useCreateSaleMutation();
  const paymentType = useWatch({ control: form.control, name: "paymentType" });
  const initialPayment = useWatch({ control: form.control, name: "initialPayment" });
  const isInstallments = paymentType === "INSTALLMENTS";
  const [isNotRegisteredNoticeHidden, setIsNotRegisteredNoticeHidden] = useState(false);

  useEffect(() => {
    // Back to cash: the written initial payment no longer applies.
    if (!isInstallments) {
      form.setValue("initialPayment", undefined);
      form.clearErrors("initialPayment");
    }
  }, [form, isInstallments]);

  // Editing hides an old «not found» notice. The attempt itself stays while
  // this screen is open: whether a re-send reuses its key is decided only by
  // the request content (picking the same customer again keeps it).
  useEffect(
    () =>
      form.subscribe({
        name: ["paymentType", "method", "customerId", "initialPayment"],
        formState: { values: true },
        callback: () => setIsNotRegisteredNoticeHidden(true),
      }),
    [form],
  );

  const isLocked = mutation.isPending || mutation.isSuccess || saleAttempt.isSubmitLocked;
  const hasPendingChanges =
    review.changes.length > 0 || hasCatalogRefreshFailed || isCustomerUnresolved;

  const { submitCount, errors, isSubmitted } = form.formState;
  const hasCustomerError = Boolean(errors.customerId);

  useEffect(() => {
    if (form.getValues("customerId") !== selectedCustomerId) {
      form.setValue("customerId", selectedCustomerId, { shouldValidate: isSubmitted });
    }
  }, [form, selectedCustomerId, isSubmitted]);

  useEffect(() => {
    // A missing customer is not an input of the form: after a submit that
    // failed for it, focus its search box.
    if (submitCount > 0 && hasCustomerError) {
      customerSearchRef.current?.focus();
    }
  }, [submitCount, hasCustomerError]);

  const handleFormSubmit = form.handleSubmit(
    (values) => {
      if (isLocked || hasPendingChanges || review.currentLines.length === 0) {
        return;
      }

      setIsNotRegisteredNoticeHidden(false);
      const request = buildCreateSaleRequest(
        values,
        cashRegisterId,
        buildSaleCreateLines(review.currentLines),
      );
      mutation.mutate(request, {
        // Only while this screen is open: never move a user who left.
        onSuccess: (createdSale) => {
          const confirmationState: SaleConfirmationState = {
            createdSale,
            expectedTotal: total,
          };
          navigate(getSaleConfirmationPath(createdSale.id), {
            replace: true,
            state: confirmationState,
          });
        },
      });
    },
  );

  return {
    form,
    selectedCustomer,
    /** Customer in the address, even when they cannot be sold to. */
    customerId: targetCustomer.customerId,
    selectCustomer: targetCustomer.selectCustomer,
    customerSearchRef,
    hasPlan,
    isInstallments,
    total,
    pendingBalance: getPendingBalance(total, isInstallments ? initialPayment : undefined),
    isLocked,
    isSubmitting: isLocked || form.formState.isSubmitting,
    canSubmit: !hasPendingChanges,
    serverErrorMessage: mutation.errorMessage,
    isNotRegisteredNoticeHidden,
    handleFormSubmit,
  };
}

export type ChargeSaleFormController = ReturnType<typeof useChargeSaleForm>;
