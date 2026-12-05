import { zodResolver } from "@hookform/resolvers/zod";
import { Clock, Unlock } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { FormField } from "@/shared/ui/molecules/form-field";
import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
} from "@/shared/ui";
import { useCurrentDateTime } from "@/features/cash-register/hooks/use-current-date-time";
import { useOpenCashRegisterMutation } from "@/features/cash-register/hooks/use-open-cash-register-mutation";
import {
  openCashRegisterSchema,
  type OpenCashRegisterFormValues,
} from "@/features/cash-register/types/open-cash-register-form";
import { formatCurrency, formatDateTime } from "@/shared/utils/format";
import { cn } from "@/shared/utils/utils";

const OPENING_TIME_REFRESH_INTERVAL_MS = 30_000;

function OpenCashRegister() {
  const navigate = useNavigate();
  const now = useCurrentDateTime(OPENING_TIME_REFRESH_INTERVAL_MS);

  const {
    handleSubmit,
    control,
    formState: { isSubmitting },
  } = useForm<OpenCashRegisterFormValues>({
    resolver: zodResolver(openCashRegisterSchema),
    defaultValues: {
      initialAmount: undefined,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const mutation = useOpenCashRegisterMutation({
    onOpened: () => navigate("/cajas", { replace: true }),
  });

  const onSubmit = (values: OpenCashRegisterFormValues) => {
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
