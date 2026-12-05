import { ArrowLeft, History, Lock, Receipt, Unlock, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "@/components/page-header";
import { QueryStateView } from "@/components/query-state-view";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/state-view";
import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { MoneyAmount } from "@/components/values/money-amount";
import { useOpenCashRegisterQuery } from "@/features/cash-register/hooks/use-open-cash-register-query";
import { parseApiDate } from "@/shared/utils/date";
import { formatDateTime } from "@/shared/utils/format";
import type { CashRegister as CashRegisterRecord } from "@/features/cash-register/types/cash-register.type";

function CashRegister() {
  const query = useOpenCashRegisterQuery();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Caja"
        description="Abre el turno para comenzar a vender y consulta el estado de la caja."
      />

      <QueryStateView
        query={query}
        loadingTitle="Verificando la caja"
        loadingDescription="Estamos consultando si hay un turno abierto."
        errorTitle="No pudimos consultar la caja"
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
        errorSecondaryAction={
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft />
              Volver al inicio
            </Link>
          </Button>
        }
        isEmpty={(register) => register === null}
        empty={
          <EmptyState
            icon={Lock}
            title="No hay caja abierta"
            description="Para comenzar a vender necesitas abrir una caja."
            actions={
              <Button asChild size="lg">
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
        }
      >
        {(openRegister) =>
          openRegister ? (
            <ActiveCashRegisterPanel register={openRegister} />
          ) : null
        }
      </QueryStateView>
    </div>
  );
}

function ActiveCashRegisterPanel({
  register,
}: {
  register: CashRegisterRecord;
}) {
  // Una fecha inválida o ausente se trata como "sin fecha" (no "Invalid Date").
  const openedAt = parseApiDate(register.openedAt);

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
          value={<MoneyAmount amount={register.initialAmount} />}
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
          <CardTitle as="h2">Movimientos del turno</CardTitle>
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
