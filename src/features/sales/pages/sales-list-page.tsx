import { Plus, Wallet } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { useAuthStore } from "@/features/auth";
import { useCashRegisterHistoryQuery } from "@/features/cash-register";
import { useCustomersQuery } from "@/features/customers";
import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";

import { getSalesListErrorMessage } from "../api/sale.api";
import type { SaleSummaryOutput } from "../api/sale-response";
import { SaleListCustomersNotice } from "../components/sale-list-customers-notice";
import { SaleListFilters } from "../components/sale-list-filters";
import { SaleListLoadingSkeleton } from "../components/sale-list-loading-skeleton";
import { SaleListTable } from "../components/sale-list-table";
import { SaleListTotals } from "../components/sale-list-totals";
import { SaleNumberSearch } from "../components/sale-number-search";
import { useSalesListFilters } from "../hooks/use-sales-list-filters";
import { useSalesListQuery } from "../hooks/use-sales-list-query";
import {
  ALL_USERS,
  buildSaleListRows,
  buildSaleListUserOptions,
  getCustomerNamesStatus,
  summarizeSaleListRows,
} from "../utils/sale-list";
import { getCashRegistersOpenOnDay } from "../utils/sale-list-cash-registers";
import { getSaleListFilterSummary } from "../utils/sale-list-filter-summary";

/** Stable empty list while the sales are not loaded (loading or error). */
const NO_SALES: SaleSummaryOutput[] = [];

function SalesListPage() {
  const currentUser = useAuthStore((state) => state.user);
  const cashRegistersQuery = useCashRegisterHistoryQuery();
  const filters = useSalesListFilters(cashRegistersQuery.data);
  const salesQuery = useSalesListQuery(filters.requestFilters);
  const customersQuery = useCustomersQuery();

  const sales = salesQuery.data ?? NO_SALES;
  const customerNamesStatus = getCustomerNamesStatus({
    hasData: customersQuery.data !== undefined,
    isPending: customersQuery.isPending,
    isError: customersQuery.isError,
    fetchStatus: customersQuery.fetchStatus,
  });
  const appliedUserId = filters.applied.userId;

  const customersById = useMemo(
    () =>
      new Map(
        (customersQuery.data ?? []).map((customer) => [customer.id, customer]),
      ),
    [customersQuery.data],
  );
  // The backend has no user filter: it is applied on the loaded day.
  const visibleSales = useMemo(
    () =>
      appliedUserId === ALL_USERS
        ? sales
        : sales.filter((sale) => sale.userId === appliedUserId),
    [appliedUserId, sales],
  );
  const rows = useMemo(
    () => buildSaleListRows(visibleSales, customersById, customerNamesStatus),
    [visibleSales, customersById, customerNamesStatus],
  );
  const totals = useMemo(
    () => summarizeSaleListRows(visibleSales),
    [visibleSales],
  );
  const userOptions = useMemo(
    () => buildSaleListUserOptions(sales, currentUser, filters.draft.userId),
    [sales, currentUser, filters.draft.userId],
  );

  const dayCashRegisters = useMemo(
    () =>
      getCashRegistersOpenOnDay(
        cashRegistersQuery.data ?? [],
        filters.draft.day,
      ),
    [cashRegistersQuery.data, filters.draft.day],
  );

  function handleFiltersApply() {
    const isSameRequest = filters.applyFilters();

    // A new server filter changes the query key, which fetches by itself.
    if (isSameRequest) {
      void salesQuery.refetch();
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Lista de ventas del día"
        description="Consulta las ventas registradas, lo pagado y los saldos pendientes."
        action={
          <>
            <Button
              type="button"
              variant={filters.isPendingOnly ? "secondary" : "outline"}
              aria-pressed={filters.isPendingOnly}
              onClick={filters.togglePendingOnly}
            >
              <Wallet aria-hidden="true" />
              Pendiente de cobrar
            </Button>
            <Button asChild>
              <Link to="/ventas/nueva">
                <Plus aria-hidden="true" />
                Nueva venta
              </Link>
            </Button>
          </>
        }
      />

      <SaleNumberSearch />

      {/* Outside the query states: after an error the user can still query
          another day or filter. */}
      <SaleListFilters
        date={filters.draft.date}
        onDateChange={filters.setDate}
        cashRegisters={dayCashRegisters}
        // Without the history (loading or failed) the day cannot be judged.
        isLoadingCashRegisters={cashRegistersQuery.data === undefined}
        cashRegisterId={filters.draft.cashRegisterId}
        onCashRegisterChange={filters.setCashRegisterId}
        users={userOptions}
        userId={filters.draft.userId}
        onUserChange={filters.setUserId}
        status={filters.draft.status}
        onStatusChange={filters.setStatus}
        summary={getSaleListFilterSummary(filters.applied, {
          cashRegisters: cashRegistersQuery.data ?? [],
          users: userOptions,
        })}
        activeCount={filters.activeFilterCount}
        onApply={handleFiltersApply}
        onReset={filters.resetFilters}
        headingRef={filters.filtersHeadingRef}
      />

      <QueryStateView
        query={salesQuery}
        retryScope={filters.filterSignature}
        loadingTitle="Cargando ventas"
        loading={<SaleListLoadingSkeleton />}
        errorTitle="No pudimos cargar las ventas"
        errorFallback="Revisa tu conexión e inténtalo de nuevo."
        getErrorMessage={getSalesListErrorMessage}
      >
        {(_sales, { isRefreshing }) => (
          <div className="space-y-8">
            {customerNamesStatus === "error" ? (
              <SaleListCustomersNotice
                onRetry={() => customersQuery.refetch()}
                isRetrying={customersQuery.isFetching}
              />
            ) : null}

            <SaleListTable
              rows={rows}
              isRefreshing={isRefreshing}
              filterSignature={filters.filterSignature}
              hasFilters={filters.hasFilters}
              onClearFilters={filters.resetFilters}
              onShowPreviousDay={filters.showPreviousDay}
            />

            <SaleListTotals totals={totals} isRefreshing={isRefreshing} />
          </div>
        )}
      </QueryStateView>
    </div>
  );
}

export { SalesListPage };
