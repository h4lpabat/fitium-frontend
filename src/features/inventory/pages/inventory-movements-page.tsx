import { ArrowLeft, ArrowLeftRight } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { InventoryMovementFilters } from "@/features/inventory/components/inventory-movement-filters";
import { INVENTORY_MOVEMENTS_TITLE_ID } from "@/features/inventory/components/inventory-movement-heading-ids";
import { InventoryMovementStats } from "@/features/inventory/components/inventory-movement-stats";
import { InventoryMovementsTable } from "@/features/inventory/components/inventory-movements-table";
import { getInventoryMovementErrorMessage } from "@/features/inventory/hooks/get-inventory-movement-error-message";
import { useInventoryMovementFilters } from "@/features/inventory/hooks/use-inventory-movement-filters";
import { useInventoryMovementsQuery } from "@/features/inventory/hooks/use-inventory-movements-query";
import { useInventoryProductOptions } from "@/features/inventory/hooks/use-inventory-product-options";
import { toInventoryMovementRows } from "@/features/inventory/utils/inventory-movement-list";
import { Button } from "@/shared/ui/atoms/button";
import { PageHeader } from "@/shared/ui/atoms/page-header";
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
    activeFilterCount,
    hasFilters,
    filtersHeadingRef,
    clearFilters,
  } = useInventoryMovementFilters();

  const movementsQuery = useInventoryMovementsQuery(filters);
  const { products, productsById, isLoadingProducts } =
    useInventoryProductOptions();

  const movements = movementsQuery.data;
  const rows = useMemo(
    () => toInventoryMovementRows(movements, productsById),
    [movements, productsById],
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Movimientos de inventario"
        description="Consulta las entradas, ventas, ajustes y cancelaciones que modificaron el stock."
        action={
          <Button asChild variant="outline">
            <Link to="/productos">
              <ArrowLeft />
              Volver a productos
            </Link>
          </Button>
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
        isEmpty={(movementList) => movementList.length === 0 && !hasFilters}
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
          <div className="space-y-8">
            <InventoryMovementFilters
              products={products}
              isLoadingProducts={isLoadingProducts}
              productFilter={productFilter}
              onProductFilterChange={setProductFilter}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
              startDate={startDate}
              onStartDateChange={setStartDate}
              endDate={endDate}
              onEndDateChange={setEndDate}
              activeCount={activeFilterCount}
              onClearFilters={clearFilters}
              headingRef={filtersHeadingRef}
            />

            {rows.length > 0 ? (
              <InventoryMovementStats rows={rows} hasFilters={hasFilters} />
            ) : null}

            <InventoryMovementsTable
              rows={rows}
              isRefreshing={isRefreshing}
              filterSignature={filterSignature}
              hasFilters={hasFilters}
              onClearFilters={clearFilters}
            />
          </div>
        )}
      </QueryStateView>
    </div>
  );
}

export { InventoryMovements };
