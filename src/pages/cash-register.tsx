import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  History,
  Lock,
  Receipt,
  RotateCcw,
  Unlock,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  getCashRegisterErrorMessage,
  getOpenCashRegister,
} from "@/api/cash-register.api";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-view";
import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from "@/components/ui";
import { formatCurrency, formatDateTime } from "@/lib/format";
import {
  OPEN_CASH_REGISTER_QUERY_KEY,
  type CashRegister as CashRegisterRecord,
} from "@/types/cash-register.type";

function CashRegister() {
  const {
    data: openRegister,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useQuery({
    queryKey: OPEN_CASH_REGISTER_QUERY_KEY,
    queryFn: getOpenCashRegister,
    retry: false,
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Caja"
        description="Abre el turno para comenzar a vender y consulta el estado de la caja."
      />

      {isPending ? (
        <LoadingState
          title="Verificando la caja"
          description="Estamos consultando si hay un turno abierto."
        />
      ) : isError ? (
        <ErrorState
          title="No pudimos consultar la caja"
          description={getCashRegisterErrorMessage(
            error,
            "Revisa tu conexión e inténtalo de nuevo.",
          )}
          actions={
            <Button onClick={() => void refetch()} disabled={isFetching}>
              {isFetching ? (
                <Spinner className="text-current" />
              ) : (
                <RotateCcw />
              )}
              Reintentar
            </Button>
          }
          secondaryAction={
            <Button asChild variant="ghost" size="sm">
              <Link to="/">
                <ArrowLeft />
                Volver al inicio
              </Link>
            </Button>
          }
        />
      ) : openRegister ? (
        <ActiveCashRegisterPanel register={openRegister} />
      ) : (
        <EmptyState
          icon={Lock}
          title="No hay caja abierta"
          description="Para comenzar a vender necesitas abrir una caja."
          actions={
            <Button
              asChild
              size="lg"
              className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
            >
              <Link to="/abrir">
                <Unlock />
                Abrir caja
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
                Historial de cajas
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
}

function ActiveCashRegisterPanel({
  register,
}: {
  register: CashRegisterRecord;
}) {
  const openedAt = register.openedAt ? new Date(register.openedAt) : null;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]">
        <div className="space-y-2">
          <Badge variant="success">Turno activo</Badge>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">
              La caja está abierta
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {openedAt
                ? `Abierta el ${formatDateTime(openedAt)}. `
                : "El turno está en curso. "}
              Ya puedes registrar ventas y movimientos.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link to="/cajas/historial">
              <History />
              Historial de cajas
            </Link>
          </Button>
          <Button asChild>
            <Link to={`/cerrar/${register.id}`}>
              <Lock />
              Cerrar caja
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Monto inicial"
          value={formatCurrency(register.initialAmount)}
          hint="Efectivo base registrado al abrir"
          icon={Wallet}
        />
        <StatCard
          label="Estado del turno"
          value="Abierta"
          hint="Operando con normalidad"
          icon={Lock}
        />
        <StatCard
          label="Movimientos"
          value="Próximamente"
          hint="El detalle de ventas y retiros estará disponible en una próxima versión"
          icon={Receipt}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Movimientos del turno</CardTitle>
          <CardDescription>
            Ventas, ingresos y retiros registrados desde la apertura.
          </CardDescription>
          <CardAction>
            <Badge variant="secondary">Próximamente</Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          <EmptyState
            compact
            icon={Receipt}
            title="Próximamente"
            description="El detalle de los movimientos del turno se habilitará en una próxima versión."
            className="bg-muted/30 shadow-none ring-0"
          />
        </CardContent>
      </Card>
    </section>
  );
}

export { CashRegister };
