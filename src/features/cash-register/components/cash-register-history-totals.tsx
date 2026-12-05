import { History, Lock, Unlock } from "lucide-react";

import { StatCard } from "@/shared/ui/atoms/stat-card";
import { formatDate } from "@/shared/utils/format";

type CashRegisterHistoryTotalsProps = {
  totalCount: number;
  openCount: number;
  closedCount: number;
  lastClosedAt: Date | null;
};

function CashRegisterHistoryTotals({
  totalCount,
  openCount,
  closedCount,
  lastClosedAt,
}: CashRegisterHistoryTotalsProps) {
  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Turnos registrados"
        value={totalCount}
        hint={
          closedCount > 0
            ? `${closedCount} cierres registrados`
            : "Aperturas en el historial"
        }
        icon={History}
      />
      <StatCard
        label="Cajas abiertas"
        value={openCount}
        hint={openCount > 0 ? "Turno en curso" : "Sin caja abierta"}
        icon={Unlock}
      />
      <StatCard
        label="Cajas cerradas"
        value={closedCount}
        hint={
          lastClosedAt
            ? `Último cierre: ${formatDate(lastClosedAt)}`
            : "Aún no hay cierres"
        }
        icon={Lock}
      />
    </section>
  );
}

export { CashRegisterHistoryTotals };
