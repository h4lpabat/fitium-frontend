import { CircleCheck, Hourglass } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";

import type { SaleAttemptState } from "../hooks/use-sale-attempt";

type SaleAttemptNoticeProps = {
  saleAttempt: SaleAttemptState;
  /** Charge screen of this sale. */
  chargePath: string;
};

/**
 * On the new sale screen: what became of the last sale whose answer was
 * uncertain (still being checked, or found registered).
 */
function SaleAttemptNotice({ saleAttempt, chargePath }: SaleAttemptNoticeProps) {
  if (saleAttempt.registeredSaleId) {
    return (
      <Alert variant="success">
        <CircleCheck aria-hidden="true" />
        <AlertTitle>La venta anterior sí quedó registrada</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>No sabíamos si se había guardado; el servidor la tiene. No la vuelvas a registrar.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link to={`/ventas/${encodeURIComponent(saleAttempt.registeredSaleId)}`}>
                Ver la venta registrada
              </Link>
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={saleAttempt.dismiss}>
              Entendido
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  if (saleAttempt.status === "registered-unconfirmed") {
    return (
      <Alert variant="success">
        <CircleCheck aria-hidden="true" />
        <AlertTitle>La venta anterior quedó registrada</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>
            El servidor la guardó, pero no pudimos leer la respuesta. Búscala en las ventas de
            hoy; no la vuelvas a registrar.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link to="/ventas">Ver las ventas de hoy</Link>
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={saleAttempt.dismiss}>
              Entendido
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  if (saleAttempt.isSubmitLocked) {
    return (
      <Alert variant="warning">
        <Hourglass aria-hidden="true" />
        <AlertTitle>Hay una venta pendiente de confirmar</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>
            No sabemos todavía si la última venta se registró. No se puede cobrar otra hasta
            comprobarlo.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link to={chargePath}>Ver el estado del cobro</Link>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}

export { SaleAttemptNotice };
