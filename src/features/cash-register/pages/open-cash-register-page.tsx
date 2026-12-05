import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Clock, Unlock } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";

import {
  getCashRegisterErrorMessage,
  openCashRegister,
} from "@/api/cash-register.api";
import { queryKeys } from "@/shared/api/query-keys";
import { FormErrorAlert } from "@/components/form/form-error-alert";
import { FormField } from "@/components/form/form-field";
import { NumericField } from "@/components/form/numeric-field";
import { SubmitButton } from "@/components/form/submit-button";
import { ValuePreview } from "@/components/form/value-preview";
import { PageHeader } from "@/components/page-header";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
import { formatCurrency, formatDateTime } from "@/shared/utils/format";
import { cn } from "@/shared/utils/utils";

const MIN_OPENING_AMOUNT_COP = 1_000;

const openCashRegisterSchema = z.object({
  initialAmount: z
    .number({
      error: (issue) =>
        issue.input === undefined || issue.input === null
          ? "Ingresa el monto inicial."
          : "Escribe un monto inicial válido en pesos enteros, sin centavos.",
    })
    .int("El monto debe ser un número entero, sin centavos.")
    .positive("El monto inicial debe ser mayor que cero.")
    .min(
      MIN_OPENING_AMOUNT_COP,
      `El monto mínimo para abrir caja es ${formatCurrency(MIN_OPENING_AMOUNT_COP)}.`,
    ),
});

type CashRegisterFormValues = z.infer<typeof openCashRegisterSchema>;

function OpenCashRegister() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => new Date());

  const {
    handleSubmit,
    control,
    formState: { isSubmitting },
  } = useForm<CashRegisterFormValues>({
    resolver: zodResolver(openCashRegisterSchema),
    defaultValues: {
      initialAmount: undefined,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30_000);

    return () => window.clearInterval(interval);
  }, []);

  const mutation = useToastMutation({
    mutationFn: openCashRegister,
    invalidateKeys: [queryKeys.cashRegisters.all],
    successToast: {
      title: "Caja abierta",
      description: "El turno se inició correctamente.",
    },
    errorDisplay: "inline",
    errorTitle: "No se pudo abrir la caja",
    errorFallback: "No se pudo abrir la caja. Inténtalo de nuevo.",
    getErrorMessage: getCashRegisterErrorMessage,
    onSuccess: (register) => {
      queryClient.setQueryData(queryKeys.cashRegisters.open(), register);
      navigate("/cajas", { replace: true });
    },
  });

  const onSubmit = (values: CashRegisterFormValues) => {
    if (mutation.isPending) {
      return;
    }

    mutation.mutate(values.initialAmount);
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Abrir caja"
        description="Registra el efectivo inicial para iniciar el turno y comenzar a vender."
      />

      <Card className="mx-auto w-full max-w-lg">
        <CardHeader>
          <CardTitle as="h2" className="text-xl">
            Apertura de turno
          </CardTitle>
          <CardDescription>
            Indica cuánto efectivo hay en caja al comenzar. La fecha y la hora
            se registran automáticamente.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            id="open-cash-register-form"
            className="space-y-5"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            <NumericField
              control={control}
              name="initialAmount"
              id="initial-amount"
              label="Monto inicial"
              prefix="$"
              placeholder="0"
              help="Efectivo con el que inicia el turno."
              readOnly={mutation.isPending}
              renderPreview={(value) => (
                <ValuePreview
                  value={value === undefined ? null : formatCurrency(value)}
                  emptyText="Escribe el monto para ver cómo se interpretará."
                />
              )}
            />

            <FormField
              id="opening-date"
              label="Fecha y hora de apertura"
              icon={Clock}
              help="Se toma automáticamente al confirmar la apertura."
            >
              {(a11y) => (
                <Input
                  {...a11y}
                  value={formatDateTime(now)}
                  readOnly
                  className={cn(
                    a11y.className,
                    "bg-muted/50 font-medium text-foreground",
                  )}
                />
              )}
            </FormField>

            <FormErrorAlert
              title="No se pudo abrir la caja"
              message={mutation.errorMessage ?? undefined}
            />
          </form>
        </CardContent>

        <CardFooter className="flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/cajas")}
            disabled={mutation.isPending}
          >
            Cancelar
          </Button>
          <SubmitButton
            form="open-cash-register-form"
            pending={mutation.isPending || isSubmitting}
            label="Confirmar apertura"
            pendingLabel="Abriendo caja…"
            icon={Unlock}
          />
        </CardFooter>
      </Card>
    </div>
  );
}

export { OpenCashRegister };
