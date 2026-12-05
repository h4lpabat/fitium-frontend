import type { ComponentProps, ReactNode } from "react";

import { Spinner } from "@/shared/ui/atoms/spinner";
import { TableSearchInput } from "@/shared/ui/molecules/table-search-input";
import { cn } from "@/shared/utils/utils";

type ListDataTableHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Extra `h2` props (e.g. `id` and `tabIndex={-1}` to move focus to it). */
  headingProps?: Omit<ComponentProps<"h2">, "children">;
  /** Search box settings; omit when the list does not search. */
  search?: { label: string; placeholder: string };
  searchValue: string;
  onSearchChange: (value: string) => void;
  actions?: ReactNode;
  busy: boolean;
};

/** Inner header of `ListDataTable`: title, subtitle, search and actions. */
function ListDataTableHeader({
  title,
  description,
  headingProps,
  search,
  searchValue,
  onSearchChange,
  actions,
  busy,
}: ListDataTableHeaderProps) {
  const { className: headingClassName, ...restHeadingProps } =
    headingProps ?? {};

  return (
    <header className="flex flex-wrap items-start justify-between gap-4 p-5">
      <div className="space-y-1">
        <h2
          {...restHeadingProps}
          className={cn(
            "text-base font-medium tracking-tight",
            restHeadingProps.tabIndex !== undefined &&
              "rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            headingClassName,
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>

      {search || actions || busy ? (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {busy ? (
            // Visual only: TableStatus makes the announcement (no role="status").
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Spinner className="size-3.5" aria-hidden="true" />
              Actualizando…
            </span>
          ) : null}
          {search ? (
            <TableSearchInput
              value={searchValue}
              onChange={onSearchChange}
              label={search.label}
              placeholder={search.placeholder}
            />
          ) : null}
          {actions}
        </div>
      ) : null}
    </header>
  );
}

export { ListDataTableHeader, type ListDataTableHeaderProps };
