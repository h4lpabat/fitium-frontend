import { Banknote, CalendarClock } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/atoms/card";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { cn } from "@/shared/utils/utils";

import type { ChargeSaleFormController } from "../hooks/use-charge-sale-form";
import type { SalePaymentType } from "../types/sale";
import { PaymentMethodField } from "./payment-method-field";

const PAYMENT_TYPE_OPTIONS: ReadonlyArray<{
  value: SalePaymentType;
  label: string;
  description: string;
  icon: typeof Banknote;
}> = [
  { value: "CASH", label: "Contado", description: "Paga el total ahora.", icon: Banknote },
  {
    value: "INSTALLMENTS",
    label: "Abonos",
    description: "Paga una parte (o nada) hoy y queda un saldo pendiente.",
    icon: CalendarClock,
  },
];

type ChargeSalePaymentSectionProps = {
  chargeForm: ChargeSaleFormController;
};

/** Payment type, method and, for installments, the initial payment. */
function ChargeSalePaymentSection({ chargeForm }: ChargeSalePaymentSectionProps) {
  const { form, isSubmitting, isInstallments, pendingBalance } = chargeForm;

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Pago</CardTitle>
        <CardDescription>Cómo paga el cliente esta venta.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Tipo de pago</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {PAYMENT_TYPE_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={cn(
                  "flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border border-input p-3",
                  "has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  isSubmitting && "pointer-events-none opacity-60",
                )}
              >
                <input
                  type="radio"
                  value={option.value}
                  {...form.register("paymentType")}
                  aria-disabled={isSubmitting ? true : undefined}
                  onClick={(clickEvent) => {
                    // Not `disabled`: a focused radio would drop focus to <body>.
                    if (isSubmitting) clickEvent.preventDefault();
                  }}
                  className="mt-1 size-4 accent-primary"
                />
                <option.icon className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 space-y-1">
                  <span className="block text-sm font-medium">{option.label}</span>
                  <span className="block text-xs text-muted-foreground">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <PaymentMethodField
          methodFieldProps={form.register("method")}
          error={form.formState.errors.method?.message}
          isReadOnly={isSubmitting}
        />

        {isInstallments ? (
          <div className="space-y-4 rounded-2xl bg-muted/30 p-4">
            <NumericField
              control={form.control}
              name="initialPayment"
              id="sale-initial-payment"
              label="¿Cuánto paga hoy?"
              prefix="$"
              placeholder="0"
              readOnly={isSubmitting}
              help="Opcional. En pesos enteros y menor que el total; si paga todo, elige Contado."
            />
            <div className="flex items-end justify-between gap-4 border-t border-border/60 pt-3">
              <p className="text-sm font-medium">Saldo pendiente</p>
              <MoneyAmount amount={pendingBalance} className="text-xl font-semibold" />
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export { ChargeSalePaymentSection };
