import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import type { CashRegister } from "@/features/cash-register";
import { useDocumentTitle } from "@/shared/hooks/use-document-title";
import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";

import { NewSaleCatalogSection } from "../components/new-sale-catalog-section";
import { SaleAttemptNotice } from "../components/sale-attempt-notice";
import { SaleCartPanel } from "../components/sale-cart-panel";
import { SaleCashStatus } from "../components/sale-cash-status";
import { SaleOpenRegisterGate } from "../components/sale-open-register-gate";
import { useSaleAttempt } from "../hooks/use-sale-attempt";
import { useSaleCart } from "../hooks/use-sale-cart";

function NewSaleWorkspace({ cashRegister }: { cashRegister: CashRegister }) {
  const cart = useSaleCart();
  const navigate = useNavigate();

  function handleCancelSale() {
    cart.clear();
    navigate("/ventas");
  }

  function handleCharge() {
    if (!cart.isEmpty) {
      navigate("/ventas/nueva/cobrar");
    }
  }

  return (
    <div className="space-y-6">
      <SaleCashStatus cashRegister={cashRegister} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          <NewSaleCatalogSection cart={cart} />
        </div>
        <aside className="lg:sticky lg:top-28">
          <SaleCartPanel cart={cart} onCancelSale={handleCancelSale} onCharge={handleCharge} />
        </aside>
      </div>
    </div>
  );
}

/** `/ventas/nueva`: pick products or a plan and build the cart. */
function NewSalePage() {
  useDocumentTitle("Nueva venta");
  const saleAttempt = useSaleAttempt();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nueva venta"
        description="Elige productos o un plan, revisa el carrito y cobra. La membresía se crea al confirmar el cobro."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/ventas">
              <ArrowLeft aria-hidden="true" />
              Volver a ventas
            </Link>
          </Button>
        }
      />
      <SaleAttemptNotice saleAttempt={saleAttempt} />
      <SaleOpenRegisterGate noRegisterDescription="Abre la caja para poder vender: cada venta entra en la caja abierta.">
        {(cashRegister) => <NewSaleWorkspace cashRegister={cashRegister} />}
      </SaleOpenRegisterGate>
    </div>
  );
}

export { NewSalePage };
