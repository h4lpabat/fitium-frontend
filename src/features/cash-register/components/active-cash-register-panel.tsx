import { History, Lock, Receipt, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import { StatCard } from "@/shared/ui/atoms/stat-card";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import type { CashRegister as CashRegisterRecord } from "@/features/cash-register/types/cash-register.type";
import { parseApiDate } from "@/shared/utils/date";
import { formatDateTime } from "@/shared/utils/format";

function ActiveCashRegisterPanel({
  register,
}: {
  register: CashRegisterRecord;
}) {
  // An invalid or missing date is treated as "no date" (never "Invalid Date").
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

export { ActiveCashRegisterPanel };
