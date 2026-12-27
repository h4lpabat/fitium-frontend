import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/shared/ui/atoms/badge";
import { Button } from "@/shared/ui/atoms/button";
import { Input } from "@/shared/ui/atoms/input";
import { EmptyState } from "@/shared/ui/molecules/state-view";

import type { SaleCartController } from "../hooks/use-sale-cart";
import type { SaleCatalogEntry } from "../types/sale-cart";
import {
  ALL_SALE_CATEGORIES,
  filterSaleCatalogEntries,
  getSaleCatalogEntryUnavailableReason,
  getSaleCategories,
} from "../utils/sale-catalog";
import { SaleCatalogCard } from "./sale-catalog-card";
import { SaleCategoryFilter } from "./sale-category-filter";

const SALE_CATALOG_HEADING_ID = "sale-catalog-heading";

type SaleCatalogProps = {
  entries: readonly SaleCatalogEntry[];
  cart: SaleCartController;
};

/** Search, category filter and the sellable catalog of the new sale. */
function SaleCatalog({ entries, cart }: SaleCatalogProps) {
  const [search, setSearch] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState(ALL_SALE_CATEGORIES);
  const categories = useMemo(() => getSaleCategories(entries), [entries]);
  // A category that disappeared (e.g. its last product sold out) falls back to all.
  const activeCategoryId = categories.some((category) => category.id === selectedCategoryId)
    ? selectedCategoryId
    : ALL_SALE_CATEGORIES;
  const visibleEntries = useMemo(
    () => filterSaleCatalogEntries(entries, search, activeCategoryId),
    [entries, search, activeCategoryId],
  );
  const isPlanInCart = cart.planLine !== null;
  const hasFilters = search.trim().length > 0 || activeCategoryId !== ALL_SALE_CATEGORIES;

  function handleClearFiltersButtonClick() {
    setSearch("");
    setSelectedCategoryId(ALL_SALE_CATEGORIES);
  }

  return (
    <section aria-labelledby={SALE_CATALOG_HEADING_ID} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id={SALE_CATALOG_HEADING_ID} className="text-lg font-semibold tracking-tight">
            Catálogo
          </h2>
          <p className="text-sm text-muted-foreground">
            Busca un producto o plan y agrégalo al carrito. Solo se permite un plan por venta.
          </p>
        </div>
        <Badge variant="muted">
          {visibleEntries.length} {visibleEntries.length === 1 ? "resultado" : "resultados"}
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(changeEvent) => setSearch(changeEvent.target.value)}
            placeholder="Buscar producto o plan…"
            aria-label="Buscar producto o plan"
            className="pl-9"
          />
        </div>
        <SaleCategoryFilter
          categories={categories}
          activeCategoryId={activeCategoryId}
          onCategoryChange={setSelectedCategoryId}
        />
      </div>

      {visibleEntries.length === 0 ? (
        <EmptyState
          compact
          icon={Search}
          title="Sin resultados"
          description="No hay productos ni planes que coincidan con la búsqueda y la categoría elegidas."
          actions={
            hasFilters ? (
              <Button type="button" variant="outline" onClick={handleClearFiltersButtonClick}>
                Limpiar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul aria-label="Productos y planes disponibles" className="grid gap-3 sm:grid-cols-2">
          {visibleEntries.map((entry) => (
            <li key={entry.id} className="min-w-0">
              <SaleCatalogCard
                entry={entry}
                unavailableReason={getSaleCatalogEntryUnavailableReason(
                  entry,
                  cart.getQuantityInCart(entry.id),
                  isPlanInCart,
                )}
                onAddEntry={cart.addEntry}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export { SaleCatalog };
