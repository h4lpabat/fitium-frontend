import type { UseQueryResult } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/atoms/card";
import { IconTile } from "@/shared/ui/atoms/icon-tile";
import { EmptyState } from "@/shared/ui/molecules/state-view";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import type { QueryContentMeta } from "@/shared/ui/organisms/query-state-view";
import { cn } from "@/shared/utils/utils";

import { getDashboardErrorMessage } from "../api/dashboard-error";
import { OfflineStaleNotice } from "./offline-stale-notice";

type DashboardWidgetEmpty = {
  title: string;
  description: string;
  /** Secondary action to create the first record (never the page's primary one). */
  actionLabel: string;
  actionTo: string;
};

type DashboardWidgetProps<TData> = {
  title: string;
  description?: ReactNode;
  icon: LucideIcon;
  query: UseQueryResult<TData>;
  errorFallback: string;
  isEmpty?: (data: TData) => boolean;
  empty?: DashboardWidgetEmpty;
  /** First-load placeholder with the size of the final content (no layout shift). */
  skeleton: ReactNode;
  className?: string;
  children: (data: TData, meta: QueryContentMeta) => ReactNode;
};

/**
 * Dashboard card with its own loading, error (Retry, offline), empty and
 * content states, so one failing chart never breaks the rest of the page.
 * Errors are not live alerts: the page announces failures once.
 */
function DashboardWidget<TData>({
  title,
  description,
  icon,
  query,
  errorFallback,
  isEmpty,
  empty,
  skeleton,
  className,
  children,
}: DashboardWidgetProps<TData>) {
  const titleId = useId();

  return (
    <Card className={className} aria-labelledby={titleId} role="region">
      <CardHeader>
        <div className="flex min-w-0 items-start gap-3">
          <IconTile icon={icon} size="sm" />
          <div className="min-w-0 space-y-1">
            <CardTitle as="h2" id={titleId}>
              {title}
            </CardTitle>
            {description ? <CardDescription>{description}</CardDescription> : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <QueryStateView
          query={query}
          loadingTitle={`Cargando ${title.toLowerCase()}`}
          errorTitle={`No pudimos cargar ${title.toLowerCase()}`}
          errorFallback={errorFallback}
          getErrorMessage={getDashboardErrorMessage}
          focusTarget={titleId}
          titleAs="h3"
          compact
          announceError={false}
          loading={
            <div aria-busy="true">
              <span className="sr-only">{`Cargando ${title.toLowerCase()}…`}</span>
              {skeleton}
            </div>
          }
          isEmpty={isEmpty}
          empty={
            empty ? (
              <EmptyState
                title={empty.title}
                description={empty.description}
                icon={icon}
                titleAs="h3"
                compact
                announce={false}
                actions={
                  <Button asChild variant="outline">
                    <Link to={empty.actionTo}>{empty.actionLabel}</Link>
                  </Button>
                }
              />
            ) : undefined
          }
        >
          {(data, meta) => (
            <>
              <OfflineStaleNotice
                query={query}
                isPlaceholderData={meta.isPlaceholderData}
                focusTarget={titleId}
              />
              <div
              aria-busy={meta.isRefreshing}
              className={cn(
                "transition-opacity duration-200",
                meta.isPlaceholderData && "opacity-60",
              )}
            >
              {children(data, meta)}
              </div>
            </>
          )}
        </QueryStateView>
      </CardContent>
    </Card>
  );
}

export { DashboardWidget, type DashboardWidgetEmpty };
