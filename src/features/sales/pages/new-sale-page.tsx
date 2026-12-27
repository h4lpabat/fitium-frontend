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
import { SaleTargetCustomerNotice } from "../components/sale-target-customer-notice";
import { useSaleAttempt } from "../hooks/use-sale-attempt";
import { useSaleCart } from "../hooks/use-sale-cart";
import { useSaleTargetCustomer, type SaleTargetCustomer } from "../hooks/use-sale-target-customer";
import { getChargeSalePath } from "../utils/new-sale-path";

const SALES_LIST_PATH = "/ventas";

/** Where the sale started: the customer it is for, or the list of sales. */
function getOriginPath({ customer }: SaleTargetCustomer): string {
  return customer ? `/clientes/${encodeURIComponent(customer.id)}` : SALES_LIST_PATH;
}

type NewSaleWorkspaceProps = {
  cashRegister: CashRegister;
  targetCustomer: SaleTargetCustomer;
};

function NewSaleWorkspace({ cashRegister, targetCustomer }: NewSaleWorkspaceProps) {
  const cart = useSaleCart();
  const navigate = useNavigate();

  function handleCancelSale() {
    cart.clear();
    navigate(getOriginPath(targetCustomer));
  }

  function handleCharge() {
    if (!cart.isEmpty) {
      navigate(getChargeSalePath(targetCustomer.customerId));
    }
  }

  return (
    <div className="space-y-6">
      <SaleTargetCustomerNotice targetCustomer={targetCustomer} />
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
  const targetCustomer = useSaleTargetCustomer();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nueva venta"
        description="Elige productos o un plan, revisa el carrito y cobra. La membresía se crea al confirmar el cobro."
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to={getOriginPath(targetCustomer)}>
              <ArrowLeft aria-hidden="true" />
              {targetCustomer.customer ? "Volver al cliente" : "Volver a ventas"}
            </Link>
          </Button>
        }
      />
      <SaleAttemptNotice
        saleAttempt={saleAttempt}
        chargePath={getChargeSalePath(targetCustomer.customerId)}
      />
      <SaleOpenRegisterGate noRegisterDescription="Abre la caja para poder vender: cada venta entra en la caja abierta.">
        {(cashRegister) => <NewSaleWorkspace cashRegister={cashRegister} targetCustomer={targetCustomer} />}
      </SaleOpenRegisterGate>
    </div>
  );
}

export { NewSalePage };
