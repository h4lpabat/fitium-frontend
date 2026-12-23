import { Check } from "lucide-react";
import { useEffect, useId, useState, type KeyboardEvent } from "react";

import { Input } from "@/shared/ui/atoms/input";
import { matchesSearch } from "@/shared/utils/table/search-filter";
import { cn } from "@/shared/utils/utils";

type SearchableSelectOption = { value: string; label: string };

type SearchableSelectListProps = {
  listboxId: string;
  listboxLabel: string;
  value: string;
  options: SearchableSelectOption[];
  pinnedValues: string[];
  searchLabel: string;
  searchPlaceholder: string;
  emptyMessage: string;
  onOptionSelect: (value: string) => void;
  onTabKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
};

/** Search field and listbox. It is mounted only while the popup is open. */
function SearchableSelectList({
  listboxId,
  listboxLabel,
  value,
  options,
  pinnedValues,
  searchLabel,
  searchPlaceholder,
  emptyMessage,
  onOptionSelect,
  onTabKeyDown,
}: SearchableSelectListProps) {
  const optionIdPrefix = useId();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const visibleOptions = options.filter(
    (option) =>
      pinnedValues.includes(option.value) || matchesSearch(option.label, query),
  );
  const hasNoMatches =
    query.trim() !== "" &&
    visibleOptions.every((option) => pinnedValues.includes(option.value));
  const activeOption = visibleOptions[activeIndex];
  const activeOptionId = activeOption
    ? `${optionIdPrefix}-${activeOption.value}`
    : undefined;

  useEffect(() => {
    if (activeOptionId) {
      document
        .getElementById(activeOptionId)
        ?.scrollIntoView?.({ block: "nearest" });
    }
  }, [activeOptionId]);

  function handleSearchInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const lastIndex = visibleOptions.length - 1;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex(Math.min(activeIndex + 1, lastIndex));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(activeIndex < 0 ? lastIndex : Math.max(activeIndex - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeOption) {
        onOptionSelect(activeOption.value);
      }
    } else if (event.key === "Tab") {
      onTabKeyDown(event);
    }
  }

  return (
    <>
      <Input
        role="combobox"
        aria-label={searchLabel}
        aria-expanded="true"
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={activeOptionId}
        autoComplete="off"
        placeholder={searchPlaceholder}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(-1);
        }}
        onKeyDown={handleSearchInputKeyDown}
      />
      <ul
        id={listboxId}
        role="listbox"
        aria-label={listboxLabel}
        className="max-h-64 overflow-y-auto overscroll-contain"
      >
        {visibleOptions.map((option, index) => (
          <li
            key={option.value}
            id={`${optionIdPrefix}-${option.value}`}
            role="option"
            aria-selected={option.value === value}
            // Keeps the focus on the search field while clicking.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onOptionSelect(option.value)}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 wrap-anywhere hover:bg-accent hover:text-accent-foreground",
              index === activeIndex &&
                "bg-accent text-accent-foreground ring-2 ring-ring ring-inset",
            )}
          >
            {option.label}
            {option.value === value ? (
              <Check className="size-4 shrink-0" aria-hidden="true" />
            ) : null}
          </li>
        ))}
      </ul>
      <p role="status" className="px-2 text-muted-foreground empty:hidden">
        {hasNoMatches ? emptyMessage : null}
      </p>
    </>
  );
}

export { SearchableSelectList, type SearchableSelectOption };
