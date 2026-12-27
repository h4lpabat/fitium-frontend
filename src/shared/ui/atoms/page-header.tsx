import * as React from "react";

import { useDocumentTitle } from "@/shared/hooks/use-document-title";
import { cn } from "@/shared/utils/utils";

type PageHeaderProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** Keeps the action beside the title on phones, at its own size. */
  isCompact?: boolean;
  /** Secondary menu in the corner of the title, so `action` keeps its own line on phones. */
  titleMenu?: React.ReactNode;
  className?: string;
};

function PageHeader({
  title,
  description,
  action,
  isCompact = false,
  titleMenu,
  className,
}: PageHeaderProps) {
  useDocumentTitle(title);

  return (
    <header
      className={cn(
        "flex flex-wrap items-start justify-between gap-4 sm:gap-5",
        isCompact && "flex-nowrap items-center",
        className,
      )}
    >
      <div className={cn("min-w-0 space-y-2", titleMenu && "max-sm:w-full")}>
        <div className="flex items-center justify-between gap-2">
          <h1 className="min-w-0 text-2xl font-semibold tracking-tight text-balance break-words sm:text-3xl">
            {title}
          </h1>
          {titleMenu}
        </div>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      {action ? (
        <div
          className={cn(
            "flex flex-wrap items-center gap-2",
            isCompact ? "shrink-0" : "w-full *:grow sm:w-auto sm:*:grow-0",
          )}
        >
          {action}
        </div>
      ) : null}
    </header>
  );
}

export { PageHeader, type PageHeaderProps };
