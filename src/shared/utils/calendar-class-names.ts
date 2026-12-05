import type { ClassNames, DayPickerProps } from "react-day-picker";

import { cn } from "@/shared/utils/utils";

type CalendarClassNamesOptions = {
  /** Result of react-day-picker `getDefaultClassNames()`. */
  defaultClassNames: ClassNames;
  /** Button variant classes for the previous/next month buttons. */
  navButtonClassName: string;
  captionLayout: DayPickerProps["captionLayout"];
  showWeekNumber: boolean | undefined;
};

/** Tailwind classes of every `Calendar` slot, merged with the library ones. */
export function getCalendarClassNames({
  defaultClassNames,
  navButtonClassName,
  captionLayout,
  showWeekNumber,
}: CalendarClassNamesOptions): Partial<ClassNames> {
  return {
    root: cn("w-fit", defaultClassNames.root),
    months: cn(
      "relative flex flex-col gap-4 md:flex-row",
      defaultClassNames.months
    ),
    month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
    nav: cn(
      "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
      defaultClassNames.nav
    ),
    button_previous: cn(
      navButtonClassName,
      "size-(--cell-size) rounded-full p-0 select-none aria-disabled:opacity-40",
      defaultClassNames.button_previous
    ),
    button_next: cn(
      navButtonClassName,
      "size-(--cell-size) rounded-full p-0 select-none aria-disabled:opacity-40",
      defaultClassNames.button_next
    ),
    month_caption: cn(
      "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
      defaultClassNames.month_caption
    ),
    dropdowns: cn(
      "flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
      defaultClassNames.dropdowns
    ),
    dropdown_root: cn(
      "relative rounded-(--cell-radius)",
      defaultClassNames.dropdown_root
    ),
    dropdown: cn(
      "absolute inset-0 bg-popover opacity-0",
      defaultClassNames.dropdown
    ),
    caption_label: cn(
      "font-medium select-none",
      captionLayout === "label"
        ? "text-sm"
        : "flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
      defaultClassNames.caption_label
    ),
    month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
    weekdays: cn("flex", defaultClassNames.weekdays),
    weekday: cn(
      "flex-1 rounded-(--cell-radius) text-xs font-normal text-muted-foreground select-none",
      defaultClassNames.weekday
    ),
    week: cn("mt-1.5 flex w-full", defaultClassNames.week),
    week_number_header: cn(
      "w-(--cell-size) select-none",
      defaultClassNames.week_number_header
    ),
    week_number: cn(
      "text-xs text-muted-foreground select-none",
      defaultClassNames.week_number
    ),
    day: cn(
      "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
      showWeekNumber
        ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
        : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
      defaultClassNames.day
    ),
    range_start: cn(
      "relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
      defaultClassNames.range_start
    ),
    range_middle: cn("rounded-none", defaultClassNames.range_middle),
    range_end: cn(
      "relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
      defaultClassNames.range_end
    ),
    today: cn(
      "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
      defaultClassNames.today
    ),
    outside: cn(
      "text-muted-foreground aria-selected:text-muted-foreground",
      defaultClassNames.outside
    ),
    disabled: cn(
      "text-muted-foreground opacity-40",
      defaultClassNames.disabled
    ),
    hidden: cn("invisible", defaultClassNames.hidden),
  };
}
