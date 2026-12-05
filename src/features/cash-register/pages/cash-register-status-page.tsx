import { ArrowLeft, History, Lock, Unlock } from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui";
import { ActiveCashRegisterPanel } from "@/features/cash-register/components/active-cash-register-panel";
import { useOpenCashRegisterQuery } from "@/features/cash-register/hooks/use-open-cash-register-query";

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

export { CashRegister };
