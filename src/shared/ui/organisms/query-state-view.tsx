import { useState } from "react";

import { getApiErrorMessage, OFFLINE_MESSAGE } from "@/shared/api/http";
import { RetryButton } from "@/shared/ui/molecules/retry-button";
import { ErrorState, LoadingState } from "@/shared/ui/molecules/state-view";

import type {
  QueryContentMeta,
  QueryStateViewProps,
} from "./query-state-view.types";

const DEFAULT_ERROR_FALLBACK = "Revisa tu conexión e inténtalo de nuevo.";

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
  loading,
  titleAs,
  compact,
  announceError = true,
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
        announce={announceError}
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

    if (loading !== undefined) {
      return <>{loading}</>;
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
