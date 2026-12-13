import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { Button } from "@/shared/ui";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { CustomerBalanceCard } from "@/features/customers/components/customer-balance-card";
import {
  CUSTOMER_DETAIL_HEADING_ID,
  focusCustomerDetailHeading,
} from "@/features/customers/components/customer-detail-heading";
import { CustomerFormDialog } from "@/features/customers/components/customer-form-dialog";
import { CustomerMembershipSection } from "@/features/customers/components/customer-membership-section";
import { CustomerProfileCard } from "@/features/customers/components/customer-profile-card";
import { CustomerSaleDetailDialog } from "@/features/customers/components/customer-sale-detail-dialog";
import { CustomerSalesHistorySection } from "@/features/customers/components/customer-sales-history-section";
import { useCustomerDetailPage } from "@/features/customers/hooks/use-customer-detail-page";
import { getCustomerDisplayName } from "@/features/customers/utils/customer";

function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const {
    historyQuery,
    isEditOpen,
    setEditOpen,
    getEditTrigger,
    openEditDialog,
    selectedSale,
    isSaleDetailOpen,
    openSaleDetail,
    closeSaleDetail,
    getSaleTrigger,
  } = useCustomerDetailPage(id);

  const customer = historyQuery.data?.customer ?? null;
  const pageTitle = customer
    ? `Historial de ${getCustomerDisplayName(customer)}`
    : "Historial del cliente";

  return (
    <div className="space-y-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/clientes">
            <ArrowLeft aria-hidden="true" />
            Volver a clientes
          </Link>
        </Button>
      </div>

      <div
        id={CUSTOMER_DETAIL_HEADING_ID}
        tabIndex={-1}
        className="outline-none"
      >
        <PageHeader
          title={pageTitle}
          description="Consulta los datos, la membresía y las ventas de este cliente."
        />
      </div>

      <QueryStateView
        query={historyQuery}
        loadingTitle="Cargando el cliente"
        loadingDescription="Estamos consultando sus datos, membresía y ventas."
        errorTitle="No pudimos cargar el cliente"
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
        focusTarget={CUSTOMER_DETAIL_HEADING_ID}
        errorSecondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/clientes">
              <ArrowLeft aria-hidden="true" />
              Volver a clientes
            </Link>
          </Button>
        }
      >
        {(history) => (
          <div className="space-y-6">
            <CustomerProfileCard
              customer={history.customer}
              onEdit={openEditDialog}
            />

            <CustomerBalanceCard balance={history.pendingBalance} />

            <CustomerMembershipSection
              membership={history.currentMembership}
            />

            <CustomerSalesHistorySection
              sales={history.sales}
              onSelectSale={openSaleDetail}
            />
          </div>
        )}
      </QueryStateView>

      <CustomerFormDialog
        mode="edit"
        open={isEditOpen}
        onOpenChange={setEditOpen}
        customer={customer}
        returnFocusTo={getEditTrigger}
        fallbackFocus={focusCustomerDetailHeading}
      />

      <CustomerSaleDetailDialog
        sale={selectedSale}
        open={isSaleDetailOpen}
        onClose={closeSaleDetail}
        returnFocusTo={getSaleTrigger}
        fallbackFocus={focusCustomerDetailHeading}
      />
    </div>
  );
}

export { CustomerDetail };
