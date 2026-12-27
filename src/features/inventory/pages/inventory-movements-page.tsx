import { ArrowLeft, ArrowLeftRight } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { InventoryMovementFilters } from "@/features/inventory/components/inventory-movement-filters";
import { INVENTORY_MOVEMENTS_TITLE_ID } from "@/features/inventory/components/inventory-movement-heading-ids";
import { InventoryMovementsHeader } from "@/features/inventory/components/inventory-movements-header";
import { InventoryMovementsTable } from "@/features/inventory/components/inventory-movements-table";
import { getInventoryMovementErrorMessage } from "@/features/inventory/hooks/get-inventory-movement-error-message";
import { useInventoryMovementFilters } from "@/features/inventory/hooks/use-inventory-movement-filters";
import { useInventoryMovementsQuery } from "@/features/inventory/hooks/use-inventory-movements-query";
import { useInventoryProductOptions } from "@/features/inventory/hooks/use-inventory-product-options";
import {
  filterMovementsByType,
  toInventoryMovementRows,
} from "@/features/inventory/utils/inventory-movement-list";
import { Button } from "@/shared/ui/atoms/button";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";

function InventoryMovements() {
  const {
    productFilter,
    setProductFilter,
    typeFilter,
    setTypeFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    filters,
    filterSignature,
    activeDateCount,
    hasServerFilters,
    hasFilters,
    clearFilters,
  } = useInventoryMovementFilters();

  const movementsQuery = useInventoryMovementsQuery(filters);
  const { products, productsById, isLoadingProducts } =
    useInventoryProductOptions();

  const movements = movementsQuery.data;
  // While a failed filter is retried the query holds the previous filter's
  // data, but the page still shows the error.
  const isRetryingAfterError =
    movementsQuery.isPlaceholderData && movementsQuery.errorUpdateCount > 0;
  const rows = useMemo(
    () => toInventoryMovementRows(movements, productsById),
    [movements, productsById],
  );

  return (
    <div className="space-y-4">
      <InventoryMovementsHeader
        rows={
          movementsQuery.isSuccess && !isRetryingAfterError
            ? filterMovementsByType(rows, typeFilter)
            : []
        }
      />

      <QueryStateView
        query={movementsQuery}
        retryScope={filterSignature}
        loadingTitle="Cargando los movimientos"
        loadingDescription="Estamos consultando las entradas, ventas, ajustes y cancelaciones del inventario."
        errorTitle="No pudimos cargar los movimientos"
        getErrorMessage={getInventoryMovementErrorMessage}
        focusTarget={INVENTORY_MOVEMENTS_TITLE_ID}
        errorSecondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/productos">
              <ArrowLeft />
              Volver a productos
            </Link>
          </Button>
        }
        isEmpty={(movementList) => movementList.length === 0 && !hasServerFilters}
        empty={
          <EmptyState
            icon={ArrowLeftRight}
            title="Todavía no hay movimientos"
            description="Cuando registres entradas, ventas, ajustes o cancelaciones, aparecerán aquí con su fecha y efecto en el stock."
            actions={
              <Button asChild>
                <Link to="/productos">
                  <ArrowLeft />
                  Ir a productos
                </Link>
              </Button>
            }
          />
        }
      >
        {(_movementList, { isRefreshing }) => (
          <InventoryMovementsTable
            rows={rows}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            filterSignature={filterSignature}
            hasFilters={hasFilters}
            onClearFilters={clearFilters}
            isRefreshing={isRefreshing}
            renderFilters={(sortToggle) => (
              <InventoryMovementFilters
                products={products}
                isLoadingProducts={isLoadingProducts}
                productFilter={productFilter}
                onProductFilterChange={setProductFilter}
                startDate={startDate}
                onStartDateChange={setStartDate}
                endDate={endDate}
                onEndDateChange={setEndDate}
                activeDateCount={activeDateCount}
                hasFilters={hasServerFilters}
                onClearFilters={clearFilters}
                sortToggle={sortToggle}
              />
            )}
          />
        )}
      </QueryStateView>
    </div>
  );
}

export { InventoryMovements };
