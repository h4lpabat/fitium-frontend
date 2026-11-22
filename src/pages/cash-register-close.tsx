import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { z } from "zod";

import {
  closeCashRegister,
  getByIdCashRegister,
  getCashRegisterErrorMessage,
} from "@/api/cash-register.api";
import { queryKeys } from "@/api/query-keys";
import { FormErrorAlert } from "@/components/form/form-error-alert";
import { NumericField } from "@/components/form/numeric-field";
import { SubmitButton } from "@/components/form/submit-button";
import { ValuePreview } from "@/components/form/value-preview";
import { PageHeader } from "@/components/page-header";
import { QueryStateView } from "@/components/query-state-view";
import { ErrorState, StateView } from "@/components/state-view";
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
  Spinner,
} from "@/components/ui";
import { MoneyAmount } from "@/components/values/money-amount";
import { useToastMutation } from "@/hooks/use-toast-mutation";
import { parseCashRegisterDate } from "@/lib/cash-register";
import {
  formatCurrency,
  formatDateTime,
  formatSignedCurrency,
  roundCurrency,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CashRegisterDetail } from "@/types/cash-register.type";

const MIN_COUNTED_AMOUNT = 0;
const MAX_COUNTED_AMOUNT = 99_999_999;

function isNonNegativeAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

const countedAmountSchema = z
  .number({
    error: (issue) =>
      issue.input === undefined || issue.input === null
        ? "Ingresa el monto contado."
        : "Escribe un monto contado válido en pesos enteros, sin centavos.",
  })
  .int("El monto debe ser en pesos enteros, sin centavos.")
  .min(
    MIN_COUNTED_AMOUNT,
    `El monto mínimo para cerrar caja es ${formatCurrency(MIN_COUNTED_AMOUNT)}.`,
  )
  .max(
    MAX_COUNTED_AMOUNT,
    `El monto contado no puede superar ${formatCurrency(MAX_COUNTED_AMOUNT)}.`,
  );

const closeCashRegisterSchema = z.object({ countedAmount: countedAmountSchema });

type CloseCashRegisterFormValues = z.infer<typeof closeCashRegisterSchema>;

/** Mismo schema que el envío: solo hay cálculo o vista previa con un valor válido. */
function toValidCountedAmount(value: unknown): number | null {
  const parsed = countedAmountSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function readAmount(value: unknown): number | null {
  return isNonNegativeAmount(value) ? roundCurrency(value) : null;
}

function differenceOf(amount: number | null, expected: number | null) {
  return amount !== null && expected !== null
    ? roundCurrency(amount - expected)
    : null;
}

function BackToCashLink() {
  return (
    <Button asChild>
      <Link to="/cajas">
        <ArrowLeft />
        Volver a caja
      </Link>
    </Button>
  );
}

function SecondaryLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
      <Link to={to}>{children}</Link>
    </Button>
  );
}

function CloseCashRegister() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const cashRegisterId = id?.trim() ?? "";
  const hasCashRegisterId = cashRegisterId.length > 0;
  const detailKey = queryKeys.cashRegisters.detail(cashRegisterId);

  const query = useQuery({
    queryKey: detailKey,
    queryFn: () => getByIdCashRegister(cashRegisterId),
    enabled: hasCashRegisterId,
    retry: false,
  });
  const cashRegister = query.data;

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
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
  const successRef = useRef<HTMLDivElement>(null);

  const mutation = useToastMutation({
    mutationFn: (countedAmount: number) =>
      closeCashRegister(cashRegisterId, countedAmount),
    invalidateKeys: [queryKeys.cashRegisters.all],
    successToast: (_cashRegister, countedAmount) => ({
      title: "Caja cerrada",
      description: `El turno se cerró con ${formatCurrency(
        countedAmount,
      )} en efectivo.`,
    }),
    errorDisplay: "inline",
    errorTitle: "No se pudo cerrar la caja",
    errorFallback: "No se pudo cerrar la caja. Inténtalo de nuevo.",
    getErrorMessage: getCashRegisterErrorMessage,
    onSuccess: () => {
      setIsConfirmOpen(false);
      queryClient.setQueryData(queryKeys.cashRegisters.open(), null);
    },
    onError: () => {
      setIsConfirmOpen(false);
      // Si otra persona ya cerró la caja (o el cierre se guardó sin
      // confirmarse), la nueva consulta lo mostrará en vez de dejar reintentar.
      void queryClient.invalidateQueries({ queryKey: detailKey });
    },
  });

  const initialAmount = readAmount(cashRegister?.initialAmount);
  const expectedAmount = readAmount(cashRegister?.expectedAmount);

  const countedAmount = toValidCountedAmount(
    useWatch({ control, name: "countedAmount" }),
  );
  const difference = differenceOf(countedAmount, expectedAmount);
  const pendingDifference = differenceOf(pendingCountedAmount, expectedAmount);
  const cashMovement = differenceOf(expectedAmount, initialAmount);

  const closedAmount = mutation.variables ?? countedAmount;
  const closedDifference = differenceOf(closedAmount, expectedAmount);

  const isClosing = mutation.isPending;

  function onSubmit(values: CloseCashRegisterFormValues) {
    if (isClosing) {
      return;
    }

    // Cerrar caja es irreversible: siempre se pide confirmación, cuadre o no.
    setPendingCountedAmount(values.countedAmount);
    setIsConfirmOpen(true);
  }

  function confirmClose() {
    if (pendingCountedAmount === null || isClosing) {
      return;
    }

    // El diálogo sigue abierto (y bloqueado) hasta que la petición termina.
    mutation.mutate(pendingCountedAmount);
  }

  function handleConfirmOpenChange(open: boolean) {
    if (!open && isClosing) {
      return;
    }

    setIsConfirmOpen(open);
  }

  function restoreFocusAfterDialog() {
    // Tras un cierre correcto el formulario ya no existe: el foco va al
    // título del estado de éxito en vez de caer al <body>.
    const successTitle = successRef.current?.querySelector<HTMLElement>("h2");

    if (successTitle) {
      successTitle.setAttribute("tabindex", "-1");
      successTitle.focus();
      return;
    }

    submitButtonRef.current?.focus();
  }

  function renderRegister(register: CashRegisterDetail | null | undefined) {
    if (!register) {
      return (
        <ErrorState
          title="No encontramos esa caja"
          description="El turno que intentas cerrar no existe o ya no está disponible."
          actions={<BackToCashLink />}
        />
      );
    }

    if (register.status === "CLOSED" || Boolean(register.closedAt)) {
      const closedAtDate = parseCashRegisterDate(register.closedAt);

      return (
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
            <SecondaryLink to="/cajas">
              <ArrowLeft />
              Volver a caja
            </SecondaryLink>
          }
        />
      );
    }

    if (initialAmount === null) {
      return (
        <ErrorState
          title="Los datos de la caja están incompletos"
          description="No pudimos leer un monto inicial válido para este turno. Vuelve a la caja e inténtalo de nuevo."
          actions={<BackToCashLink />}
        />
      );
    }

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

        <form id="close-cash-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-muted/30 p-4 sm:grid-cols-3">
              <div className="space-y-1">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Wallet className="size-3.5" aria-hidden="true" />
                  Monto inicial
                </span>
                <p className="text-lg font-semibold">
                  <MoneyAmount amount={initialAmount} />
                </p>
              </div>

              <div className="space-y-1">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <TrendingUp className="size-3.5" aria-hidden="true" />
                  Movimientos en efectivo
                </span>
                <p className="text-lg font-semibold">
                  <MoneyAmount
                    amount={cashMovement}
                    signed
                    emptyLabel="No disponible"
                    tone={
                      cashMovement === null || cashMovement === 0
                        ? "neutral"
                        : cashMovement > 0
                          ? "positive"
                          : "negative"
                    }
                  />
                </p>
              </div>

              <div className="space-y-1">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <Receipt className="size-3.5" aria-hidden="true" />
                  Monto esperado
                </span>
                <p className="text-lg font-semibold">
                  <MoneyAmount
                    amount={expectedAmount}
                    emptyLabel="No disponible"
                  />
                </p>
              </div>
            </div>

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
              renderPreview={(value) => {
                const valid = toValidCountedAmount(value);

                return (
                  <ValuePreview
                    value={valid === null ? null : formatCurrency(valid)}
                    emptyText="Escribe el monto para ver cómo se interpretará."
                  />
                );
              }}
            />

            {difference !== null ? (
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
                <p className="text-lg font-semibold">
                  <MoneyAmount amount={difference} signed />
                </p>
              </div>
            ) : null}

            {countedAmount !== null && expectedAmount === null ? (
              <Alert variant="info" role="alert">
                <Info />
                <AlertTitle>Monto esperado no disponible</AlertTitle>
                <AlertDescription>
                  El sistema no tiene un monto esperado calculado para este
                  turno. Puedes cerrar la caja con el monto contado, pero no se
                  mostrará una comparación automática.
                </AlertDescription>
              </Alert>
            ) : null}

            <FormErrorAlert
              title="No se pudo cerrar la caja"
              message={mutation.errorMessage ?? undefined}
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
            pendingLabel="Cerrando caja…"
            icon={Lock}
          />
        </CardFooter>
      </Card>
    );
  }

  // El éxito tiene prioridad: la reconsulta posterior traerá la caja CERRADA
  // (o puede fallar) y no debe tapar la confirmación del cierre.
  const content = mutation.isSuccess ? (
    <div ref={successRef}>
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
          <Button asChild size="lg" variant="ember">
            <Link to="/cajas">
              <Wallet />
              Volver a caja
            </Link>
          </Button>
        }
        secondaryAction={
          <SecondaryLink to="/cajas/historial">
            <History />
            Ver historial
          </SecondaryLink>
        }
      />
    </div>
  ) : (
    <QueryStateView
      query={query}
      loadingTitle="Consultando la caja"
      loadingDescription="Estamos cargando los montos del turno para preparar el cierre."
      errorTitle="No pudimos consultar la caja"
      getErrorMessage={(error) =>
        getCashRegisterErrorMessage(
          error,
          "Revisa tu conexión e inténtalo de nuevo.",
        )
      }
      errorSecondaryAction={
        <SecondaryLink to="/cajas">
          <ArrowLeft />
          Volver a caja
        </SecondaryLink>
      }
      focusTarget="close-cash-title"
      idle={
        <ErrorState
          title="No se identificó la caja"
          description="La dirección no incluye un identificador de caja válido. Vuelve a la caja e inicia el cierre desde ahí."
          actions={<BackToCashLink />}
        />
      }
    >
      {renderRegister}
    </QueryStateView>
  );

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
            if (isClosing) {
              event.preventDefault();
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocusAfterDialog();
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
            <AlertDialogCancel disabled={isClosing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={isClosing}
              aria-busy={isClosing || undefined}
              onClick={(event) => {
                event.preventDefault();
                confirmClose();
              }}
            >
              {isClosing ? <Spinner className="text-current" /> : <Lock />}
              {isClosing ? "Cerrando caja…" : "Confirmar cierre"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { CloseCashRegister };
