import {
  CASH_REGISTER_HISTORY_QUERY_KEY,
  OPEN_CASH_REGISTER_QUERY_KEY,
} from "@/features/cash-register/types/cash-register.type";
import { INVENTORY_MOVEMENTS_QUERY_KEY } from "@/features/inventory/types/inventory.type";
import { PRODUCTS_QUERY_KEY } from "@/features/products/types/product.type";

/**
 * Claves de React Query centralizadas. Reutiliza las constantes de
 * `src/types/*.type.ts` (una sola fuente de verdad) y mantiene los mismos
 * valores que usan hoy las páginas, para que migrar no cambie la invalidación
 * de caché.
 */
export const queryKeys = {
  categories: {
    all: ["categories"] as const,
  },
  plans: {
    all: ["plans"] as const,
  },
  products: {
    all: PRODUCTS_QUERY_KEY,
  },
  inventory: {
    /** Sin filtros es el prefijo para invalidar; con filtros, la clave de la consulta. */
    movements: <TFilters>(filters?: TFilters) =>
      filters === undefined
        ? INVENTORY_MOVEMENTS_QUERY_KEY
        : ([...INVENTORY_MOVEMENTS_QUERY_KEY, filters] as const),
  },
  cashRegisters: {
    all: ["cash-registers"] as const,
    open: () => OPEN_CASH_REGISTER_QUERY_KEY,
    history: () => CASH_REGISTER_HISTORY_QUERY_KEY,
    detail: (id: string) => ["cash-registers", "detail", id] as const,
  },
} as const;
