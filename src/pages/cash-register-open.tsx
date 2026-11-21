import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, TriangleAlert, Unlock } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import {
  getCashRegisterErrorMessage,
  openCashRegister,
} from "@/api/cash-register.api";
import { PageHeader } from "@/components/page-header";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Spinner,
} from "@/components/ui";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { OPEN_CASH_REGISTER_QUERY_KEY } from "@/types/cash-register.type";
import { z } from "zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { NumericInput } from "@/components/ui/numeric-input";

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
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CashRegisterFormValues>({
    resolver: zodResolver(openCashRegisterSchema),
    defaultValues: {
      initialAmount: undefined,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const initialAmountValue = useWatch({
    control,
    name: "initialAmount",
  });

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30_000);

    return () => window.clearInterval(interval);
  }, []);

  const mutation = useMutation({
    mutationFn: openCashRegister,
    onSuccess: (register) => {
      toast.success("Caja abierta", {
        description: "El turno se inició correctamente.",
      });
      queryClient.setQueryData(OPEN_CASH_REGISTER_QUERY_KEY, register);
      void queryClient.invalidateQueries({ queryKey: ["cash-registers"] });
      navigate("/cajas", { replace: true });
    },
    onError: (error) => {
      const message = getCashRegisterErrorMessage(
        error,
        "No se pudo abrir la caja. Inténtalo de nuevo.",
      );

      setError("root.server", {
        type: "server",
        message,
      });
      toast.error("No se pudo abrir la caja", { description: message });
    },
  });

  const onSubmit = (values: CashRegisterFormValues) => {
    if (mutation.isPending) {
      return;
    }

    clearErrors("root.server");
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
          <CardTitle className="text-xl">Apertura de turno</CardTitle>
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
            <div className="space-y-2">
              <Label htmlFor="initial-amount">Monto inicial</Label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted-foreground"
                  aria-hidden="true"
                >
                  $
                </span>
                <Controller
                  control={control}
                  name="initialAmount"
                  render={({ field }) => (
                    <NumericInput
                      ref={field.ref}
                      id="initial-amount"
                      placeholder="0"
                      aria-invalid={errors.initialAmount ? true : undefined}
                      aria-describedby={
                        errors.initialAmount
                          ? "initial-amount-help initial-amount-preview initial-amount-error"
                          : "initial-amount-help initial-amount-preview"
                      }
                      className="pl-7 font-semibold"
                      readOnly={mutation.isPending}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  )}
                />
              </div>
              <p
                id="initial-amount-help"
                className="text-xs text-muted-foreground"
              >
                Efectivo con el que inicia el turno.
              </p>
              <p
                id="initial-amount-preview"
                aria-live="polite"
                className="text-xs text-muted-foreground"
              >
                {typeof initialAmountValue === "number" &&
                Number.isFinite(initialAmountValue) ? (
                  <>
                    Se guardará:{" "}
                    <span className="font-medium text-foreground">
                      {formatCurrency(initialAmountValue)}
                    </span>
                  </>
                ) : (
                  "Escribe el monto para ver cómo se interpretará."
                )}
              </p>
              {errors.initialAmount && (
                <p
                  id="initial-amount-error"
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {errors.initialAmount.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="opening-date">Fecha y hora de apertura</Label>
              <div className="relative">
                <Clock
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="opening-date"
                  value={formatDateTime(now)}
                  readOnly
                  aria-describedby="opening-date-help"
                  className="bg-muted/50 pl-9 font-medium text-foreground"
                />
              </div>
              <p
                id="opening-date-help"
                className="text-xs text-muted-foreground"
              >
                Se toma automáticamente al confirmar la apertura.
              </p>
            </div>

            {errors.root?.server && (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>No se pudo abrir la caja</AlertTitle>
                <AlertDescription>
                  {errors.root.server.message}
                </AlertDescription>
              </Alert>
            )}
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
          <Button
            form="open-cash-register-form"
            type="submit"
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              (mutation.isPending || isSubmitting) &&
                "pointer-events-none opacity-50",
            )}
            aria-disabled={mutation.isPending || isSubmitting}
          >
            {mutation.isPending ? (
              <Spinner className="text-current" />
            ) : (
              <Unlock />
            )}
            {mutation.isPending ? "Abriendo caja…" : "Confirmar apertura"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export { OpenCashRegister };
