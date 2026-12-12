import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import type { RetryFocusTarget } from "@/shared/ui/molecules/retry-button";

export type QueryContentMeta = {
  /** `true` si `data` son los datos de la clave anterior (keepPreviousData). */
  isPlaceholderData: boolean;
  /**
   * `true` durante una recarga con datos ya en pantalla. Úsalo para
   * `aria-busy` o un indicador visual; no lo pongas en una región viva, o se
   * anunciará en cada recarga en segundo plano.
   */
  isRefreshing: boolean;
};

export type QueryStateViewProps<TData> = {
  query: UseQueryResult<TData>;
  loadingTitle: string;
  loadingDescription?: ReactNode;
  errorTitle: string;
  /**
   * Traductor del error; por defecto `getApiErrorMessage(error, errorFallback)`.
   * Acepta `(error) => string` o la firma de los helpers de módulo
   * `(error, fallback) => string` (recibe `errorFallback`).
   */
  getErrorMessage?: (error: unknown, fallback: string) => string;
  errorFallback?: string;
  /** Acción secundaria del ErrorState (p. ej. «Volver a productos»). */
  errorSecondaryAction?: ReactNode;
  /** Adónde va el foco cuando el reintento sustituye el error por el contenido. */
  focusTarget?: RetryFocusTarget;
  /**
   * Identifica la consulta mostrada (p. ej. la firma de los filtros). Si
   * cambia durante un reintento, este se da por terminado.
   */
  retryScope?: string;
  /** Con datos de relleno (`isPlaceholderData`) nunca se muestra el vacío. */
  isEmpty?: (data: TData) => boolean;
  empty?: ReactNode;
  /**
   * Si una recarga falla pero hay datos en caché, muestra los datos en vez
   * del error. Por defecto `false` (lo que hacen hoy las páginas).
   */
  keepDataOnError?: boolean;
  /**
   * Qué mostrar si la consulta está deshabilitada (`enabled: false`) y aún no
   * tiene datos. Por defecto nada (nunca se queda en «Cargando» sin fin).
   */
  idle?: ReactNode;
  /**
   * First-load content in place of the default LoadingState, e.g. a skeleton
   * with the size of the final content (avoids layout shift).
   */
  loading?: ReactNode;
  titleAs?: "h1" | "h2" | "h3";
  compact?: boolean;
  /**
   * `false` keeps the error out of the live `alert` role (a labelled region
   * instead). Default `true`.
   */
  announceError?: boolean;
  children: (data: TData, meta: QueryContentMeta) => ReactNode;
};
