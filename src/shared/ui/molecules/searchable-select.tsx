import { ChevronDown } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";

import { Button } from "@/shared/ui/atoms/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/atoms/popover";
import {
  SearchableSelectList,
  type SearchableSelectOption,
} from "@/shared/ui/molecules/searchable-select-list";

type SearchableSelectProps = {
  id: string;
  "aria-label": string;
  value: string;
  onValueChange: (value: string) => void;
  /** Rendered in this order; the caller puts the "all" option first. */
  options: SearchableSelectOption[];
  /** Options that stay visible while searching. */
  pinnedValues?: string[];
  /** Accessible name of the search field. */
  searchLabel: string;
  searchPlaceholder: string;
  emptyMessage: string;
  disabled?: boolean;
};

/** Single-choice select with a search field, for long option lists. */
function SearchableSelect({
  id,
  "aria-label": ariaLabel,
  value,
  onValueChange,
  options,
  pinnedValues = [],
  searchLabel,
  searchPlaceholder,
  emptyMessage,
  disabled,
}: SearchableSelectProps) {
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isClosingByTabRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((option) => option.value === value);

  function handleOptionSelect(nextValue: string) {
    setIsOpen(false);
    onValueChange(nextValue);
  }

  // The popup is portalled and its focus scope loops on Tab. Moving back to the
  // trigger first lets the browser continue from its place in the page.
  function handleSearchTabKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    event.stopPropagation();
    isClosingByTabRef.current = true;
    triggerRef.current?.focus();
    setIsOpen(false);
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-controls={isOpen ? listboxId : undefined}
          disabled={disabled}
          className="w-full min-w-0 justify-between border-input bg-transparent px-3 font-normal dark:bg-input/30"
        >
          <span className="truncate">{selectedOption?.label}</span>
          <ChevronDown
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={searchLabel}
        className="w-(--radix-popover-trigger-width) min-w-56 gap-2 p-2"
        onCloseAutoFocus={(event) => {
          if (isClosingByTabRef.current) {
            event.preventDefault();
            isClosingByTabRef.current = false;
          }
        }}
      >
        <SearchableSelectList
          listboxId={listboxId}
          listboxLabel={ariaLabel}
          value={value}
          options={options}
          pinnedValues={pinnedValues}
          searchLabel={searchLabel}
          searchPlaceholder={searchPlaceholder}
          emptyMessage={emptyMessage}
          onOptionSelect={handleOptionSelect}
          onTabKeyDown={handleSearchTabKeyDown}
        />
      </PopoverContent>
    </Popover>
  );
}

export { SearchableSelect, type SearchableSelectOption };
