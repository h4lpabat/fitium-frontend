/**
 * Claves de React Query centralizadas. Valores idénticos a los que usan hoy las
 * páginas (y a las constantes de `src/types/*.type.ts`), para que migrar no
 * cambie la invalidación de caché.
 */
export const queryKeys = {
  categories: {
    all: ["categories"] as const,
  },
  plans: {
    all: ["plans"] as const,
  },
  products: {
    all: ["products"] as const,
  },
  inventory: {
    /** Sin filtros es el prefijo para invalidar; con filtros, la clave de la consulta. */
    movements: <TFilters>(filters?: TFilters) =>
      filters === undefined
        ? (["inventory-movements"] as const)
        : (["inventory-movements", filters] as const),
  },
  cashRegisters: {
    all: ["cash-registers"] as const,
    open: () => ["cash-registers", "open"] as const,
    history: () => ["cash-registers", "history"] as const,
    detail: (id: string) => ["cash-registers", "detail", id] as const,
  },
} as const;
