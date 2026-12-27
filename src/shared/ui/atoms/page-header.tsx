import * as React from "react";

import { useDocumentTitle } from "@/shared/hooks/use-document-title";
import { cn } from "@/shared/utils/utils";

type PageHeaderProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

function PageHeader({
  title,
  description,
  action,
  className,
}: PageHeaderProps) {
  useDocumentTitle(title);

  return (
    <header
      className={cn(
        "flex flex-wrap items-start justify-between gap-4 sm:gap-5",
        className,
      )}
    >
      <div className="min-w-0 space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance break-words sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      {action ? (
        <div className="flex w-full flex-wrap items-center gap-2 *:grow sm:w-auto sm:*:grow-0">
          {action}
        </div>
      ) : null}
    </header>
  );
}

export { PageHeader, type PageHeaderProps };
