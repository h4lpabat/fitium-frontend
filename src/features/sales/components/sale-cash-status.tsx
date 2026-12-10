import { Unlock, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import type { CashRegister } from "@/features/cash-register";
import { Badge } from "@/shared/ui/atoms/badge";
import { Button } from "@/shared/ui/atoms/button";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";
import { parseApiDate } from "@/shared/utils/date";
import { formatDateTime } from "@/shared/utils/format";

type SaleCashStatusProps = {
  cashRegister: CashRegister;
};

/** The open register the sale goes into. */
function SaleCashStatus({ cashRegister }: SaleCashStatusProps) {
  const openedAt = parseApiDate(cashRegister.openedAt);

  return (
    <section
      aria-label="Estado de la caja"
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <div className="flex min-w-0 items-center gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-success/10 text-success">
          <Unlock className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-muted-foreground">Caja abierta desde</p>
            <Badge variant="success">Turno activo</Badge>
          </div>
          <p className="text-lg font-semibold tracking-tight tabular-nums">
            {openedAt ? formatDateTime(openedAt) : "Fecha de apertura no disponible"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Monto inicial</p>
          <MoneyAmount amount={cashRegister.initialAmount} className="text-sm font-semibold" />
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/cajas">
            <Wallet aria-hidden="true" />
            Ver caja
          </Link>
        </Button>
      </div>
    </section>
  );
}

export { SaleCashStatus };
