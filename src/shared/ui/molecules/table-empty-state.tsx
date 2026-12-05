import type { ReactNode } from "react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/atoms/empty";

type TableEmptyStateProps = {
  /** Icon element rendered inside the media tile. */
  icon: ReactNode;
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
};

/** Empty state shown by the list tables when there are no rows. */
function TableEmptyState({
  icon,
  title,
  description,
  action,
}: TableEmptyStateProps) {
  return (
    <div className="px-5 pb-5">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">{icon}</EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        {action ? <EmptyContent>{action}</EmptyContent> : null}
      </Empty>
    </div>
  );
}

export { TableEmptyState, type TableEmptyStateProps };
