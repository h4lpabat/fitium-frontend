import { Check } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { formatCurrency } from "@/shared/utils/format";
import { cn } from "@/shared/utils/utils";

import { useRegisterPaymentForm } from "../hooks/use-register-payment-form";
import { PaymentMethodField } from "./payment-method-field";

type RegisterPaymentFormProps = {
  saleId: string;
  pendingBalance: number;
};

/**
 * Amount + method. The submit button is the only main action; while the
 * request runs (and after it succeeds) it is locked and shows the progress.
 */
function RegisterPaymentForm({ saleId, pendingBalance }: RegisterPaymentFormProps) {
  const {
    control,
    methodFieldProps,
    methodError,
    serverErrorMessage,
    isSubmitting,
    handleFormSubmit,
  } = useRegisterPaymentForm({ saleId, pendingBalance });
  const saleDetailPath = `/ventas/${encodeURIComponent(saleId)}`;

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      aria-busy={isSubmitting ? true : undefined}
      className="space-y-6 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <NumericField
        control={control}
        name="amount"
        id="register-payment-amount"
        label="Monto del abono"
        prefix="$"
        placeholder="0"
        readOnly={isSubmitting}
        help={`Hasta ${formatCurrency(pendingBalance)}, el saldo pendiente. En pesos enteros.`}
      />

      <PaymentMethodField
        methodFieldProps={methodFieldProps}
        error={methodError}
        isReadOnly={isSubmitting}
      />

      <FormErrorAlert
        title="No se pudo registrar el abono"
        message={serverErrorMessage ?? undefined}
      />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          asChild
          variant="outline"
          className={cn(isSubmitting && "pointer-events-none opacity-50")}
        >
          <Link
            to={saleDetailPath}
            aria-disabled={isSubmitting ? true : undefined}
            tabIndex={isSubmitting ? -1 : undefined}
            onClick={(clickEvent) => {
              if (isSubmitting) {
                clickEvent.preventDefault();
              }
            }}
          >
            Volver sin registrar
          </Link>
        </Button>
        <SubmitButton
          pending={isSubmitting}
          label="Registrar abono"
          pendingLabel="Registrando…"
          icon={Check}
        />
      </div>
    </form>
  );
}

export { RegisterPaymentForm };
