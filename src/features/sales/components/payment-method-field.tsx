import type { UseFormRegisterReturn } from "react-hook-form";

import { FieldError } from "@/shared/ui/atoms/field-error";
import { cn } from "@/shared/utils/utils";

import { SELECTABLE_PAYMENT_METHODS } from "../types/payment-method";
import { getSalePaymentMethodLabel } from "../utils/sale-detail";

type PaymentMethodFieldProps = {
  methodFieldProps: UseFormRegisterReturn<"method">;
  error?: string;
  isReadOnly: boolean;
};

const LABEL_ID = "payment-method-label";
const ERROR_ID = "payment-method-error";

/** How the customer pays a new sale or payment (cash or transfer), as native radios. */
function PaymentMethodField({
  methodFieldProps,
  error,
  isReadOnly,
}: PaymentMethodFieldProps) {
  return (
    <div className="space-y-2">
      <p id={LABEL_ID} className="text-sm font-medium">
        Medio de pago
      </p>
      <div
        role="radiogroup"
        aria-labelledby={LABEL_ID}
        aria-describedby={error ? ERROR_ID : undefined}
        aria-invalid={error ? true : undefined}
        className="grid gap-2 sm:grid-cols-2"
      >
        {SELECTABLE_PAYMENT_METHODS.map((method) => (
          <label
            key={method}
            className={cn(
              "flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-input px-3 text-sm font-medium",
              "has-[:checked]:border-primary has-[:checked]:bg-primary/5",
              "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              isReadOnly && "pointer-events-none opacity-50",
            )}
          >
            <input
              {...methodFieldProps}
              type="radio"
              value={method}
              aria-disabled={isReadOnly ? true : undefined}
              onClick={(clickEvent) => {
                // Not `disabled`: a focused radio would drop focus to <body>.
                if (isReadOnly) {
                  clickEvent.preventDefault();
                }
              }}
              className="size-4 accent-primary"
            />
            {getSalePaymentMethodLabel(method)}
          </label>
        ))}
      </div>
      <FieldError id={ERROR_ID} message={error} />
    </div>
  );
}

export { PaymentMethodField };
