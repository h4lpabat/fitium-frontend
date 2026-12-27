import { Package } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";

import { usePlansQuery } from "@/features/membership-plans";
import { useProductsQuery } from "@/features/products";
import { getApiErrorMessage } from "@/shared/api/http";
import { Button } from "@/shared/ui/atoms/button";
import { Skeleton } from "@/shared/ui/atoms/skeleton";
import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { EmptyState, ErrorState } from "@/shared/ui/molecules/state-view";

import type { SaleCartController } from "../hooks/use-sale-cart";
import { buildSaleCatalogEntries } from "../utils/sale-catalog";
import { SaleCatalog } from "./sale-catalog";

const CATALOG_LOADING_LABEL = "Cargando catálogo";

function SaleCatalogSkeleton() {
  return (
    <section role="status" aria-label={CATALOG_LOADING_LABEL} aria-busy="true" className="space-y-4">
      <span className="sr-only">Estamos consultando los productos y planes disponibles.</span>
      <div aria-hidden="true" className="space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <div className="grid gap-3 sm:grid-cols-2">
          {["first", "second", "third", "fourth"].map((placeholderKey) => (
            <Skeleton key={placeholderKey} className="h-28 rounded-2xl sm:h-40" />
          ))}
        </div>
      </div>
    </section>
  );
}

type NewSaleCatalogSectionProps = {
  cart: SaleCartController;
};

/** Catalog of the new sale with its loading, error and empty states. */
function NewSaleCatalogSection({ cart }: NewSaleCatalogSectionProps) {
  const productsQuery = useProductsQuery();
  const plansQuery = usePlansQuery();
  const catalogEntries = useMemo(
    () => buildSaleCatalogEntries(productsQuery.data ?? [], plansQuery.data ?? []),
    [productsQuery.data, plansQuery.data],
  );

  if (productsQuery.isError || plansQuery.isError) {
    return (
      <ErrorState
        title="No pudimos cargar el catálogo"
        description={getApiErrorMessage(
          productsQuery.error ?? plansQuery.error,
          "Revisa tu conexión e inténtalo de nuevo.",
        )}
        actions={
          <RetryButton
            onRetry={() => Promise.all([productsQuery.refetch(), plansQuery.refetch()])}
            isRetrying={productsQuery.isFetching || plansQuery.isFetching}
            loadingMessage="Cargando catálogo…"
          />
        }
      />
    );
  }

  if (productsQuery.isPending || plansQuery.isPending) {
    return <SaleCatalogSkeleton />;
  }

  if (catalogEntries.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No hay productos ni planes para vender"
        description="Registra productos activos o activa un plan para poder venderlos."
        actions={
          <Button asChild variant="outline">
            <Link to="/productos">
              <Package aria-hidden="true" />
              Ir a productos
            </Link>
          </Button>
        }
      />
    );
  }

  return <SaleCatalog entries={catalogEntries} cart={cart} />;
}

export { NewSaleCatalogSection };
