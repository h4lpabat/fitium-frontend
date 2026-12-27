import { ArrowLeft, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getApiErrorMessage } from "@/shared/api/http";
import { Button } from "@/shared/ui/atoms/button";
import { Skeleton } from "@/shared/ui/atoms/skeleton";
import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { EmptyState, ErrorState } from "@/shared/ui/molecules/state-view";

import { useCurrentSaleCartReview } from "../hooks/use-current-sale-cart-review";
import type { SaleAttemptState } from "../hooks/use-sale-attempt";
import { useSaleCart } from "../hooks/use-sale-cart";
import { useSaleTargetCustomer } from "../hooks/use-sale-target-customer";
import { getNewSalePath } from "../utils/new-sale-path";
import { ChargeSaleForm } from "./charge-sale-form";

const CHECKING_PRICES_LABEL = "Comprobando precios actuales";

function ChargeSaleSkeleton() {
  return (
    <section role="status" aria-label={CHECKING_PRICES_LABEL} aria-busy="true">
      <span className="sr-only">Estamos consultando los precios y el stock actuales.</span>
      <div aria-hidden="true" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="space-y-6">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </section>
  );
}

type ChargeSaleContentProps = {
  cashRegisterId: string;
  saleAttempt: SaleAttemptState;
};

/** The charge form once the cart was checked against the server's catalog. */
function ChargeSaleContent({ cashRegisterId, saleAttempt }: ChargeSaleContentProps) {
  const cart = useSaleCart();
  const navigate = useNavigate();
  const targetCustomer = useSaleTargetCustomer();
  // Only the first read waits: later ones must not discard a filled form.
  const [hasSettledCustomer, setHasSettledCustomer] = useState(false);
  if (!hasSettledCustomer && targetCustomer.status !== "loading") {
    setHasSettledCustomer(true);
  }
  const currentReview = useCurrentSaleCartReview(cart.lines);
  const { registeredSaleId, dismiss, status: attemptStatus } = saleAttempt;

  useEffect(() => {
    // The uncertain sale turned out registered: show it instead of the form.
    if (registeredSaleId) {
      dismiss();
      navigate(`/ventas/${encodeURIComponent(registeredSaleId)}`, { replace: true });
    } else if (attemptStatus === "registered-unconfirmed") {
      // Saved but not found: the new sale screen explains it (never charge again).
      navigate("/ventas/nueva", { replace: true });
    }
  }, [registeredSaleId, attemptStatus, dismiss, navigate]);

  if (cart.isEmpty && !saleAttempt.isSubmitLocked) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="No hay productos por cobrar"
        description="El carrito está vacío. Vuelve a la venta para agregar productos o un plan."
        actions={
          <Button asChild>
            <Link to={getNewSalePath(targetCustomer.customerId)}>
              <ArrowLeft aria-hidden="true" />
              Volver a la venta
            </Link>
          </Button>
        }
      />
    );
  }

  if (currentReview.status === "error") {
    return (
      <ErrorState
        title="No pudimos comprobar los precios actuales"
        description={`${getApiErrorMessage(currentReview.error, "Revisa tu conexión.")} Sin los precios actuales no se puede cobrar.`}
        actions={
          <RetryButton
            onRetry={currentReview.retry}
            isRetrying={currentReview.isRetrying}
            loadingMessage="Comprobando precios…"
          />
        }
      />
    );
  }

  if (currentReview.status === "checking" || !hasSettledCustomer) {
    return <ChargeSaleSkeleton />;
  }

  return (
    <ChargeSaleForm
      targetCustomer={targetCustomer}
      cashRegisterId={cashRegisterId}
      review={currentReview.review}
      refreshFailure={currentReview.refreshFailure}
      saleAttempt={saleAttempt}
      onUpdateCart={() => cart.replaceLines(currentReview.review.currentLines)}
    />
  );
}

export { ChargeSaleContent };
