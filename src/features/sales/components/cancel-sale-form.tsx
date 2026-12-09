import { Ban } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { Textarea } from "@/shared/ui/atoms/textarea";
import { FormField } from "@/shared/ui/molecules/form-field";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { cn } from "@/shared/utils/utils";

import { useCancelSaleForm } from "../hooks/use-cancel-sale-form";
import {
  CANCEL_SALE_REASON_MAX_LENGTH,
  CANCEL_SALE_REASON_MIN_LENGTH,
} from "../types/cancel-sale-form";

type CancelSaleFormProps = {
  saleId: string;
};

/**
 * Reason + destructive confirmation. The submit button is the only way to
 * cancel; while the request runs it is locked and shows the progress.
 */
function CancelSaleForm({ saleId }: CancelSaleFormProps) {
  const {
    reasonFieldProps,
    reasonError,
    serverErrorMessage,
    laterSaleId,
    isSubmitting,
    handleFormSubmit,
  } = useCancelSaleForm(saleId);
  const saleDetailPath = `/ventas/${encodeURIComponent(saleId)}`;

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      aria-busy={isSubmitting ? true : undefined}
      className="space-y-6 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <FormField
        id="cancel-sale-reason"
        label="Motivo de la anulación"
        error={reasonError}
        help={`Entre ${CANCEL_SALE_REASON_MIN_LENGTH} y ${CANCEL_SALE_REASON_MAX_LENGTH} caracteres. Queda guardado en la venta.`}
      >
        {(controlProps) => (
          <Textarea
            {...controlProps}
            {...reasonFieldProps}
            rows={3}
            placeholder="Por ejemplo: venta registrada dos veces."
            aria-required="true"
            readOnly={isSubmitting}
          />
        )}
      </FormField>

      <div className="space-y-2">
        <FormErrorAlert
          title="No se pudo anular la venta"
          message={serverErrorMessage ?? undefined}
        />
        {laterSaleId ? (
          <Button asChild variant="link" className="px-0">
            <Link to={`/ventas/${encodeURIComponent(laterSaleId)}`}>
              Ver la venta más reciente
            </Link>
          </Button>
        ) : null}
      </div>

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
            No anular
          </Link>
        </Button>
        <SubmitButton
          pending={isSubmitting}
          label="Anular venta"
          pendingLabel="Anulando…"
          icon={Ban}
          variant="destructive"
        />
      </div>
    </form>
  );
}

export { CancelSaleForm };
