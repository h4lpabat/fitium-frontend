import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  History,
  Info,
  Lock,
  Receipt,
  RotateCcw,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import {
  closeCashRegister,
  getByIdCashRegister,
  getCashRegisterErrorMessage,
} from "@/api/cash-register.api";
import { PageHeader } from "@/components/page-header";
import { ErrorState, LoadingState, StateView } from "@/components/state-view";
import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Label,
  Spinner,
} from "@/components/ui";
import { NumericInput } from "@/components/ui/numeric-input";
import { Separator } from "@/components/ui/separator";
import { parseCashRegisterDate } from "@/lib/cash-register";
import {
  formatCurrency,
  formatDateTime,
  formatSignedCurrency,
  roundCurrency,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { OPEN_CASH_REGISTER_QUERY_KEY } from "@/types/cash-register.type";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const MIN_COUNTED_AMOUNT = 0;
const MAX_COUNTED_AMOUNT = 99_999_999;

function isNonNegativeAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

const closeCashRegisterSchema = z.object({
  countedAmount: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Ingresa el monto contado."
          : "Ingresa un monto válido.",
    })
    .int("El monto debe ser en pesos enteros, sin centavos.")
    .min(
      MIN_COUNTED_AMOUNT,
      `El monto mínimo para cerrar caja es ${formatCurrency(MIN_COUNTED_AMOUNT)}.`,
    )
    .max(
      MAX_COUNTED_AMOUNT,
      `El monto contado no puede superar ${formatCurrency(MAX_COUNTED_AMOUNT)}.`,
    ),
});

type CloseCashRegisterFormValues = z.infer<typeof closeCashRegisterSchema>;

function CloseCashRegister() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const cashRegisterId = id?.trim() ?? "";
  const hasCashRegisterId = cashRegisterId.length > 0;

  const {
    data: cashRegister,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["cash-registers", "detail", cashRegisterId],
    queryFn: () => getByIdCashRegister(cashRegisterId),
    enabled: hasCashRegisterId,
    retry: false,
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CloseCashRegisterFormValues>({
    resolver: zodResolver(closeCashRegisterSchema),
    defaultValues: {
      countedAmount: undefined,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingCountedAmount, setPendingCountedAmount] = useState<
    number | null
  >(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);

  const mutation = useMutation({
    mutationFn: (countedAmount: number) => {
      if (!hasCashRegisterId) {
        throw new Error("No se identificó la caja que se intenta cerrar.");
      }

      return closeCashRegister(cashRegisterId, countedAmount);
    },
    onSuccess: (_cashRegister, countedAmount) => {
      setIsConfirmOpen(false);
      toast.success("Caja cerrada", {
        description: `El turno se cerró con ${formatCurrency(
          countedAmount,
        )} en efectivo.`,
      });
      queryClient.setQueryData(OPEN_CASH_REGISTER_QUERY_KEY, null);
      void queryClient.invalidateQueries({ queryKey: ["cash-registers"] });
    },
    onError: (error) => {
      setIsConfirmOpen(false);
      toast.error("No se pudo cerrar la caja", {
        description: getCashRegisterErrorMessage(
          error,
          "No se pudo cerrar la caja. Inténtalo de nuevo.",
        ),
      });
      // Si otra persona ya cerró la caja, la nueva consulta lo mostrará en vez
      // de dejar reintentar sin fin.
      void queryClient.invalidateQueries({
        queryKey: ["cash-registers", "detail", cashRegisterId],
      });
    },
  });

  const initialAmount = isNonNegativeAmount(cashRegister?.initialAmount)
    ? roundCurrency(cashRegister.initialAmount)
    : null;
  const expectedAmount = isNonNegativeAmount(cashRegister?.expectedAmount)
    ? roundCurrency(cashRegister.expectedAmount)
    : null;

  // Usa el mismo schema para el resumen en vivo: solo hay cálculo con un valor válido.
  const countedAmountValue = useWatch({
    control,
    name: "countedAmount",
  });
  const countedParse =
    closeCashRegisterSchema.shape.countedAmount.safeParse(countedAmountValue);
  const countedAmount = countedParse.success ? countedParse.data : null;

  const difference =
    countedAmount !== null && expectedAmount !== null
      ? roundCurrency(countedAmount - expectedAmount)
      : null;

  const pendingDifference =
    pendingCountedAmount !== null && expectedAmount !== null
      ? roundCurrency(pendingCountedAmount - expectedAmount)
      : null;

  const cashMovement =
    expectedAmount !== null && initialAmount !== null
      ? roundCurrency(expectedAmount - initialAmount)
      : null;

  const hasCounted = countedAmount !== null;

  const closedAmount = mutation.variables ?? countedAmount;
  const closedDifference =
    closedAmount !== null && expectedAmount !== null
      ? roundCurrency(closedAmount - expectedAmount)
      : null;

  function onSubmit(values: CloseCashRegisterFormValues) {
    if (mutation.isPending) {
      return;
    }

    // Cerrar caja es irreversible: siempre se pide confirmación, cuadre o no.
    setPendingCountedAmount(values.countedAmount);
    setIsConfirmOpen(true);
  }

  function confirmClose() {
    if (pendingCountedAmount === null || mutation.isPending) {
      return;
    }

    // El diálogo sigue abierto (y bloqueado) hasta que la petición termina.
    mutation.mutate(pendingCountedAmount);
  }

  function handleConfirmOpenChange(open: boolean) {
    if (!open && mutation.isPending) {
      return;
    }

    setIsConfirmOpen(open);
  }

  const isAlreadyClosed =
    cashRegister?.status === "CLOSED" || Boolean(cashRegister?.closedAt);
  const closedAtDate = parseCashRegisterDate(cashRegister?.closedAt);

  let content: ReactNode;

  if (!hasCashRegisterId) {
    content = (
      <ErrorState
        title="No se identificó la caja"
        description="La dirección no incluye un identificador de caja válido. Vuelve a la caja e inicia el cierre desde ahí."
        actions={
          <Button asChild>
            <Link to="/cajas">
              <ArrowLeft />
              Volver a caja
            </Link>
          </Button>
        }
      />
    );
  } else if (isPending) {
    content = (
      <LoadingState
        title="Consultando la caja"
        description="Estamos cargando los montos del turno para preparar el cierre."
      />
    );
  } else if (isError && !mutation.isSuccess) {
    content = (
      <ErrorState
        title="No pudimos consultar la caja"
        description={getCashRegisterErrorMessage(
          error,
          "Revisa tu conexión e inténtalo de nuevo.",
        )}
        actions={
          <Button onClick={() => void refetch()} disabled={isFetching}>
            {isFetching ? <Spinner className="text-current" /> : <RotateCcw />}
            Reintentar
          </Button>
        }
        secondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/cajas">
              <ArrowLeft />
              Volver a caja
            </Link>
          </Button>
        }
      />
    );
  } else if (!cashRegister) {
    content = (
      <ErrorState
        title="No encontramos esa caja"
        description="El turno que intentas cerrar no existe o ya no está disponible."
        actions={
          <Button asChild>
            <Link to="/cajas">
              <ArrowLeft />
              Volver a caja
            </Link>
          </Button>
        }
      />
    );
  } else if (mutation.isSuccess) {
    content = (
      <StateView
        tone="success"
        icon={CheckCircle2}
        title="Caja cerrada"
        description={
          closedAmount !== null
            ? `El turno se cerró con un monto contado de ${formatCurrency(
                closedAmount,
              )}${
                closedDifference === null
                  ? ""
                  : ` y una diferencia de ${formatSignedCurrency(closedDifference)}`
              }.`
            : "El turno se cerró correctamente."
        }
        actions={
          <Button
            asChild
            size="lg"
            className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
          >
            <Link to="/cajas">
              <Wallet />
              Volver a caja
            </Link>
          </Button>
        }
        secondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/cajas/historial">
              <History />
              Ver historial
            </Link>
          </Button>
        }
      />
    );
  } else if (isAlreadyClosed) {
    content = (
      <StateView
        tone="info"
        icon={Lock}
        title="Esta caja ya está cerrada"
        description={
          closedAtDate
            ? `Este turno se cerró el ${formatDateTime(closedAtDate)}. Puedes consultar el arqueo en el historial.`
            : "Este turno ya se cerró. Puedes consultar el arqueo en el historial."
        }
        actions={
          <Button asChild>
            <Link to="/cajas/historial">
              <History />
              Ver historial
            </Link>
          </Button>
        }
        secondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/cajas">
              <ArrowLeft />
              Volver a caja
            </Link>
          </Button>
        }
      />
    );
  } else if (initialAmount === null) {
    content = (
      <ErrorState
        title="Los datos de la caja están incompletos"
        description="No pudimos leer un monto inicial válido para este turno. Vuelve a la caja e inténtalo de nuevo."
        actions={
          <Button asChild>
            <Link to="/cajas">
              <ArrowLeft />
              Volver a caja
            </Link>
          </Button>
        }
      />
    );
  } else {
    content = (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <div className="mb-1 flex items-center gap-2 text-muted-foreground">
            <Lock className="size-4" aria-hidden="true" />
            <span className="text-xs font-medium">Arqueo y cierre</span>
          </div>
          <CardTitle className="text-xl">Resumen y cierre del turno</CardTitle>
          <CardDescription>
            Compara los totales del sistema con el dinero físico contado en caja
            antes de cerrar operaciones.
          </CardDescription>
        </CardHeader>

        <form id="close-cash-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-muted/30 p-4 sm:grid-cols-3">
              <div className="space-y-1">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Wallet className="size-3.5" aria-hidden="true" />
                  Monto inicial
                </span>
                <p className="text-lg font-semibold tabular-nums">
                  {formatCurrency(initialAmount)}
                </p>
              </div>

              <div className="space-y-1">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <TrendingUp className="size-3.5" aria-hidden="true" />
                  Movimientos en efectivo
                </span>
                <p
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    cashMovement === null
                      ? "text-muted-foreground"
                      : cashMovement > 0
                        ? "text-success"
                        : cashMovement < 0
                          ? "text-destructive"
                          : "text-foreground",
                  )}
                >
                  {cashMovement === null
                    ? "No disponible"
                    : formatSignedCurrency(cashMovement)}
                </p>
              </div>

              <div className="space-y-1">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Receipt className="size-3.5" aria-hidden="true" />
                  Monto esperado
                </span>
                <p
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    expectedAmount === null && "text-muted-foreground",
                  )}
                >
                  {expectedAmount === null
                    ? "No disponible"
                    : formatCurrency(expectedAmount)}
                </p>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label
                htmlFor="counted-amount"
                className="flex items-center gap-2"
              >
                <Calculator className="size-4 text-muted-foreground" />
                Monto contado físicamente
              </Label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted-foreground"
                  aria-hidden="true"
                >
                  $
                </span>
                <Controller
                  control={control}
                  name="countedAmount"
                  render={({ field }) => (
                    <NumericInput
                      id="counted-amount"
                      placeholder="0"
                      aria-describedby={
                        errors.countedAmount
                          ? "counted-amount-help counted-amount-preview counted-amount-error"
                          : "counted-amount-help counted-amount-preview"
                      }
                      aria-invalid={errors.countedAmount ? true : undefined}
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
                id="counted-amount-help"
                className="text-xs text-muted-foreground"
              >
                Suma total de billetes y monedas físicos en la gaveta.
              </p>
              <p
                id="counted-amount-preview"
                aria-live="polite"
                className="text-xs text-muted-foreground"
              >
                {countedAmount !== null ? (
                  <>
                    Se guardará:{" "}
                    <span className="font-medium text-foreground">
                      {formatCurrency(countedAmount)}
                    </span>
                  </>
                ) : (
                  "Escribe el monto para ver cómo se interpretará."
                )}
              </p>
              {errors.countedAmount ? (
                <p
                  id="counted-amount-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.countedAmount.message}
                </p>
              ) : null}
            </div>

            {hasCounted && difference !== null ? (
              <div
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className={cn(
                  "flex items-center justify-between gap-4 rounded-xl p-4",
                  difference === 0
                    ? "bg-success/10 text-success"
                    : difference > 0
                      ? "bg-info/10 text-info"
                      : "bg-destructive/10 text-destructive",
                )}
              >
                <div className="flex items-center gap-2.5">
                  {difference === 0 ? (
                    <CheckCircle2 className="size-5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="size-5" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-sm font-semibold">
                      {difference === 0
                        ? "La caja cuadra perfectamente"
                        : difference > 0
                          ? "Sobrante en caja"
                          : "Faltante en caja"}
                    </p>
                    <p className="text-xs">
                      {difference === 0
                        ? "No hay discrepancias con el sistema."
                        : "Verifica los movimientos o retiros no registrados."}
                    </p>
                  </div>
                </div>
                <p className="text-lg font-semibold tabular-nums">
                  {formatSignedCurrency(difference)}
                </p>
              </div>
            ) : null}

            {hasCounted && expectedAmount === null ? (
              <Alert variant="info">
                <Info />
                <AlertTitle>Monto esperado no disponible</AlertTitle>
                <AlertDescription>
                  El sistema no tiene un monto esperado calculado para este
                  turno. Puedes cerrar la caja con el monto contado, pero no se
                  mostrará una comparación automática.
                </AlertDescription>
              </Alert>
            ) : null}

            {mutation.isError ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>No se pudo cerrar la caja</AlertTitle>
                <AlertDescription>
                  {getCashRegisterErrorMessage(
                    mutation.error,
                    "No se pudo cerrar la caja. Inténtalo de nuevo.",
                  )}
                </AlertDescription>
              </Alert>
            ) : null}
          </CardContent>
        </form>

        <CardFooter className="flex-wrap justify-between gap-3">
          <Button
            asChild
            variant="outline"
            aria-disabled={mutation.isPending}
            className={cn(
              mutation.isPending && "pointer-events-none opacity-50",
            )}
          >
            <Link to="/cajas">
              <ArrowLeft />
              Volver a caja
            </Link>
          </Button>
          <Button
            ref={submitButtonRef}
            form="close-cash-form"
            type="submit"
            aria-disabled={mutation.isPending}
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              mutation.isPending && "pointer-events-none opacity-50",
            )}
          >
            {mutation.isPending ? (
              <Spinner className="text-current" />
            ) : (
              <Lock />
            )}
            {mutation.isPending ? "Cerrando caja…" : "Confirmar cierre de caja"}
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Cerrar caja"
        description="Verifica el efectivo físico antes de cerrar el turno."
      />

      {content}

      <AlertDialog open={isConfirmOpen} onOpenChange={handleConfirmOpenChange}>
        <AlertDialogContent
          onEscapeKeyDown={(event) => {
            if (mutation.isPending) {
              event.preventDefault();
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            submitButtonRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar cierre de caja</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingCountedAmount === null ? (
                "Vas a cerrar el turno. Esta acción no se puede deshacer. ¿Confirmas el cierre?"
              ) : pendingDifference !== null && pendingDifference !== 0 ? (
                <>
                  Vas a cerrar el turno con un{" "}
                  {pendingDifference > 0 ? "sobrante" : "faltante"} de{" "}
                  <span className="font-semibold text-foreground">
                    {formatCurrency(Math.abs(pendingDifference))}
                  </span>
                  . Esta acción no se puede deshacer. ¿Confirmas el cierre?
                </>
              ) : pendingDifference === 0 ? (
                <>
                  La caja cuadra exacto. Vas a cerrar el turno con{" "}
                  <span className="font-semibold text-foreground">
                    {formatCurrency(pendingCountedAmount)}
                  </span>{" "}
                  contados en efectivo. Esta acción no se puede deshacer.
                  ¿Confirmas el cierre?
                </>
              ) : (
                <>
                  No hay un monto esperado para comparar. Vas a cerrar el turno
                  con{" "}
                  <span className="font-semibold text-foreground">
                    {formatCurrency(pendingCountedAmount)}
                  </span>{" "}
                  contados en efectivo. Esta acción no se puede deshacer.
                  ¿Confirmas el cierre?
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={mutation.isPending}
              aria-busy={mutation.isPending || undefined}
              onClick={(event) => {
                event.preventDefault();
                confirmClose();
              }}
            >
              {mutation.isPending ? (
                <Spinner className="text-current" />
              ) : (
                <Lock />
              )}
              {mutation.isPending ? "Cerrando caja…" : "Confirmar cierre"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { CloseCashRegister };
