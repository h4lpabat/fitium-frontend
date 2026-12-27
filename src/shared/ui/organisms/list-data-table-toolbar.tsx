import type { ComponentProps, ReactNode } from "react";

import { Spinner } from "@/shared/ui/atoms/spinner";
import { TableSearchInput } from "@/shared/ui/molecules/table-search-input";

type ListDataTableToolbarProps = {
  title: ReactNode;
  headingProps?: Omit<ComponentProps<"h2">, "children" | "className">;
  search?: { label: string; placeholder: string };
  searchValue: string;
  onSearchChange: (value: string) => void;
  actions?: ReactNode;
  busy: boolean;
};

/**
 * One-line header of a compact list. The title is only for screen readers
 * (and as a focus target): the page title already says what the list is.
 */
function ListDataTableToolbar({
  title,
  headingProps,
  search,
  searchValue,
  onSearchChange,
  actions,
  busy,
}: ListDataTableToolbarProps) {
  return (
    <header className="relative flex flex-wrap items-center gap-2">
      <h2 {...headingProps} className="sr-only">
        {title}
      </h2>
      {search ? (
        <div className="relative min-w-0 flex-1">
          <TableSearchInput
            value={searchValue}
            onChange={onSearchChange}
            label={search.label}
            placeholder={search.placeholder}
            className="sm:w-full"
          />
          {busy ? (
            // Visual only, like the bar below: TableStatus makes the announcement.
            <Spinner
              role="presentation"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted-foreground"
            />
          ) : null}
        </div>
      ) : null}
      {actions}
      {busy && !search ? (
        // In the gap above the table, so nothing moves while it loads.
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-2 h-0.5 animate-pulse rounded-full bg-primary"
        />
      ) : null}
    </header>
  );
}

export { ListDataTableToolbar, type ListDataTableToolbarProps };
