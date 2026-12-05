import type { UseQueryResult } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { getApiErrorMessage, OFFLINE_MESSAGE } from "@/shared/api/http";
import { RetryButton, type RetryFocusTarget } from "@/shared/ui/molecules/retry-button";
import { ErrorState, LoadingState } from "@/shared/ui/molecules/state-view";

const DEFAULT_ERROR_FALLBACK = "Revisa tu conexión e inténtalo de nuevo.";

type QueryContentMeta = {
  /** `true` si `data` son los datos de la clave anterior (keepPreviousData). */
  isPlaceholderData: boolean;
  /**
   * `true` durante una recarga con datos ya en pantalla. Úsalo para
   * `aria-busy` o un indicador visual; no lo pongas en una región viva, o se
   * anunciará en cada recarga en segundo plano.
   */
  isRefreshing: boolean;
};

type QueryStateViewProps<TData> = {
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
  titleAs?: "h1" | "h2";
  compact?: boolean;
  children: (data: TData, meta: QueryContentMeta) => ReactNode;
};

type RetrySnapshot = {
  error: unknown;
  scope: string | undefined;
  errorUpdateCount: number;
  dataUpdatedAt: number;
};

/**
 * Estados de una consulta: carga, error con «Reintentar», vacío y contenido.
 *
 * Al reintentar, guarda una instantánea del error mostrado: mientras no llegue
 * ni un error nuevo ni datos nuevos, el ErrorState sigue montado con el mismo
 * mensaje (el foco no se pierde), aunque la consulta vuelva a «pending» o
 * keepPreviousData devuelva los datos de otro filtro. El botón solo aparece
 * como «reintentando» mientras de verdad hay una petición (`isFetching`): sin
 * red la consulta queda en pausa y el botón sigue disponible.
 */
function QueryStateView<TData>({
  query,
  loadingTitle,
  loadingDescription,
  errorTitle,
  getErrorMessage,
  errorFallback = DEFAULT_ERROR_FALLBACK,
  errorSecondaryAction,
  focusTarget,
  retryScope,
  isEmpty,
  empty,
  keepDataOnError = false,
  idle = null,
  titleAs,
  compact,
  children,
}: QueryStateViewProps<TData>) {
  const {
    data,
    error,
    errorUpdateCount,
    dataUpdatedAt,
    fetchStatus,
    isError,
    isFetching,
    isPending,
    isPlaceholderData,
    refetch,
  } = query;

  const [retry, setRetry] = useState<RetrySnapshot | null>(null);

  const isRetryingAfterError =
    retry !== null &&
    retry.scope === retryScope &&
    retry.errorUpdateCount === errorUpdateCount &&
    retry.dataUpdatedAt === dataUpdatedAt;

  // Terminado el reintento se olvida la instantánea para que no pueda volver
  // a coincidir más adelante.
  if (retry !== null && !isRetryingAfterError) {
    setRetry(null);
  }

  const displayedError = isRetryingAfterError ? retry.error : error;

  function retryAfterError() {
    setRetry({
      error: displayedError,
      scope: retryScope,
      errorUpdateCount,
      dataUpdatedAt,
    });
    return refetch();
  }

  function renderError(description: string, onRetry: () => unknown) {
    return (
      <ErrorState
        title={errorTitle}
        description={description}
        titleAs={titleAs}
        compact={compact}
        actions={
          <RetryButton
            onRetry={onRetry}
            isRetrying={isFetching}
            focusTarget={focusTarget}
          />
        }
        secondaryAction={errorSecondaryAction}
      />
    );
  }

  const describe = (value: unknown) =>
    getErrorMessage
      ? getErrorMessage(value, errorFallback)
      : getApiErrorMessage(value, errorFallback);

  if (
    isRetryingAfterError ||
    (isError && (data === undefined || !keepDataOnError))
  ) {
    return renderError(describe(displayedError), retryAfterError);
  }

  if (isPending) {
    if (fetchStatus === "paused") {
      return renderError(OFFLINE_MESSAGE, () => refetch());
    }

    if (fetchStatus === "idle") {
      return <>{idle}</>;
    }

    return (
      <LoadingState
        title={loadingTitle}
        description={loadingDescription}
        titleAs={titleAs}
        compact={compact}
      />
    );
  }

  const content = data as TData;

  if (!isPlaceholderData && empty !== undefined && isEmpty?.(content)) {
    return <>{empty}</>;
  }

  return (
    <>
      {children(content, {
        isPlaceholderData,
        isRefreshing: isFetching,
      })}
    </>
  );
}

export { QueryStateView, type QueryContentMeta, type QueryStateViewProps };
