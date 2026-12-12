import type { UseQueryResult } from "@tanstack/react-query";

import { OFFLINE_MESSAGE } from "@/shared/api/http";
import { RetryButton, type RetryFocusTarget } from "@/shared/ui/molecules/retry-button";

type OfflineStaleNoticeProps = {
  query: UseQueryResult<unknown>;
  isPlaceholderData: boolean;
  focusTarget?: RetryFocusTarget;
};

/**
 * The new period could not be requested (no network): the previous period
 * stays dimmed on screen, so say why and offer Retry.
 */
function OfflineStaleNotice({ query, isPlaceholderData, focusTarget }: OfflineStaleNoticeProps) {
  if (!isPlaceholderData || query.fetchStatus !== "paused") return null;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-3 text-sm">
      <p>{OFFLINE_MESSAGE}</p>
      <RetryButton
        variant="outline"
        size="sm"
        onRetry={() => query.refetch()}
        isRetrying={query.isFetching}
        focusTarget={focusTarget}
      />
    </div>
  );
}

export { OfflineStaleNotice };
