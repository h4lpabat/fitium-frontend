import { ArrowLeft, Lock, Unlock } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { useOpenCashRegisterQuery, type CashRegister } from "@/features/cash-register";
import { Button } from "@/shared/ui/atoms/button";
import { Skeleton } from "@/shared/ui/atoms/skeleton";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";

const CHECKING_REGISTER_LABEL = "Verificando la caja";

function OpenRegisterSkeleton() {
  return (
    <section role="status" aria-label={CHECKING_REGISTER_LABEL} aria-busy="true">
      <span className="sr-only">Estamos consultando si hay una caja abierta.</span>
      <div
        aria-hidden="true"
        className="flex items-center gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
      >
        <Skeleton className="size-11 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-6 w-56" />
        </div>
      </div>
    </section>
  );
}

type SaleOpenRegisterGateProps = {
  /** Why a register is needed, shown when none is open. */
  noRegisterDescription: string;
  children: (cashRegister: CashRegister) => ReactNode;
};

/**
 * A sale always goes into the open register (backend
 * `SALE_CASH_REGISTER_NOT_OPEN`): without one the screen offers «Abrir caja»
 * instead of a form that would be rejected.
 */
function SaleOpenRegisterGate({ noRegisterDescription, children }: SaleOpenRegisterGateProps) {
  const registerQuery = useOpenCashRegisterQuery();

  return (
    <QueryStateView
      query={registerQuery}
      loadingTitle={CHECKING_REGISTER_LABEL}
      loading={<OpenRegisterSkeleton />}
      errorTitle="No pudimos consultar la caja"
      errorFallback="Revisa tu conexión e inténtalo de nuevo."
      errorSecondaryAction={
        <Button asChild variant="ghost" size="sm">
          <Link to="/ventas">
            <ArrowLeft aria-hidden="true" />
            Volver a ventas
          </Link>
        </Button>
      }
      isEmpty={(cashRegister) => cashRegister === null}
      empty={
        <EmptyState
          icon={Lock}
          title="No hay caja abierta"
          description={noRegisterDescription}
          actions={
            <Button asChild>
              <Link to="/abrir">
                <Unlock aria-hidden="true" />
                Abrir caja
              </Link>
            </Button>
          }
        />
      }
    >
      {(cashRegister) => (cashRegister ? children(cashRegister) : null)}
    </QueryStateView>
  );
}

export { SaleOpenRegisterGate };
