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
    <header className="flex items-center gap-2 border-b border-border/60 p-3">
      <h2 {...headingProps} className="sr-only">
        {title}
      </h2>
      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        {search ? (
          <TableSearchInput
            value={searchValue}
            onChange={onSearchChange}
            label={search.label}
            placeholder={search.placeholder}
            className="sm:w-full"
          />
        ) : null}
        {busy ? (
          // Visual only: TableStatus makes the announcement.
          <Spinner
            role="presentation"
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 my-auto size-4 text-muted-foreground"
          />
        ) : null}
      </div>
      {actions}
    </header>
  );
}

export { ListDataTableToolbar, type ListDataTableToolbarProps };
