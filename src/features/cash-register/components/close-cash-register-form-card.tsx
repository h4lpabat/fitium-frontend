import { ArrowLeft, Calculator, Lock } from "lucide-react";
import type { FormEventHandler, Ref } from "react";
import type { Control } from "react-hook-form";
import { Link } from "react-router-dom";

import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui";
import {
  toValidCountedAmount,
  type CloseCashRegisterFormValues,
} from "@/features/cash-register/types/close-cash-register-form";
import { formatCurrency } from "@/shared/utils/format";
import { cn } from "@/shared/utils/utils";

import { CloseCashRegisterDifferenceStatus } from "./close-cash-register-difference-status";
import { CloseCashRegisterSummary } from "./close-cash-register-summary";

type CloseCashRegisterFormCardProps = {
  control: Control<CloseCashRegisterFormValues>;
  onFormSubmit: FormEventHandler<HTMLFormElement>;
  initialAmount: number;
  cashMovement: number | null;
  expectedAmount: number | null;
  countedAmount: number | null;
  difference: number | null;
  isClosing: boolean;
  isSubmitting: boolean;
  closeErrorMessage: string | null;
  submitButtonRef: Ref<HTMLButtonElement>;
};

function renderCountedAmountPreview(value: number | undefined) {
  const validCountedAmount = toValidCountedAmount(value);

  return (
    <ValuePreview
      value={
        validCountedAmount === null ? null : formatCurrency(validCountedAmount)
      }
      emptyText="Escribe el monto para ver cómo se interpretará."
    />
  );
}

/** Cash count form: system totals, counted amount and the close action. */
function CloseCashRegisterFormCard({
  control,
  onFormSubmit,
  initialAmount,
  cashMovement,
  expectedAmount,
  countedAmount,
  difference,
  isClosing,
  isSubmitting,
  closeErrorMessage,
  submitButtonRef,
}: CloseCashRegisterFormCardProps) {
  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <div className="mb-1 flex items-center gap-2 text-muted-foreground">
          <Lock className="size-4" aria-hidden="true" />
          <span className="text-xs font-medium">Arqueo y cierre</span>
        </div>
        <CardTitle as="h2" id="close-cash-title" className="text-xl">
          Resumen y cierre del turno
        </CardTitle>
        <CardDescription>
          Compara los totales del sistema con el dinero físico contado en caja
          antes de cerrar operaciones.
        </CardDescription>
      </CardHeader>

      <form id="close-cash-form" onSubmit={onFormSubmit} noValidate>
        <CardContent className="space-y-6">
          <CloseCashRegisterSummary
            initialAmount={initialAmount}
            cashMovement={cashMovement}
            expectedAmount={expectedAmount}
          />

          <NumericField
            control={control}
            name="countedAmount"
            id="counted-amount"
            label={
              <>
                <Calculator
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                Monto contado físicamente
              </>
            }
            prefix="$"
            placeholder="0"
            help="Suma total de billetes y monedas físicos en la gaveta."
            readOnly={isClosing}
            renderPreview={renderCountedAmountPreview}
          />

          <CloseCashRegisterDifferenceStatus
            countedAmount={countedAmount}
            expectedAmount={expectedAmount}
            difference={difference}
          />

          <FormErrorAlert
            title="No se pudo cerrar la caja"
            message={closeErrorMessage ?? undefined}
          />
        </CardContent>
      </form>

      <CardFooter className="flex-wrap justify-between gap-3">
        <Button
          asChild
          variant="outline"
          aria-disabled={isClosing}
          className={cn(isClosing && "pointer-events-none opacity-50")}
        >
          <Link to="/cajas">
            <ArrowLeft />
            Volver a caja
          </Link>
        </Button>
        <SubmitButton
          ref={submitButtonRef}
          form="close-cash-form"
          pending={isClosing || isSubmitting}
          label="Confirmar cierre de caja"
          pendingLabel={isClosing ? "Cerrando caja…" : "Verificando montos…"}
          icon={Lock}
        />
      </CardFooter>
    </Card>
  );
}

export { CloseCashRegisterFormCard, type CloseCashRegisterFormCardProps };
