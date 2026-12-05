import { getDefaultClassNames } from "react-day-picker";
import { describe, expect, it } from "vitest";

import { getCalendarClassNames } from "@/shared/utils/calendar-class-names";

const defaultClassNames = getDefaultClassNames();

function buildClassNames(
  options: Partial<Parameters<typeof getCalendarClassNames>[0]> = {},
) {
  return getCalendarClassNames({
    defaultClassNames,
    navButtonClassName: "nav-button-variant",
    captionLayout: "label",
    showWeekNumber: false,
    ...options,
  });
}

describe("getCalendarClassNames", () => {
  it("appends the react-day-picker default class to every slot", () => {
    const classNames = buildClassNames();

    expect(Object.keys(classNames).sort()).toEqual(
      [
        "root",
        "months",
        "month",
        "nav",
        "button_previous",
        "button_next",
        "month_caption",
        "dropdowns",
        "dropdown_root",
        "dropdown",
        "caption_label",
        "month_grid",
        "weekdays",
        "weekday",
        "week",
        "week_number_header",
        "week_number",
        "day",
        "range_start",
        "range_middle",
        "range_end",
        "today",
        "outside",
        "disabled",
        "hidden",
      ].sort(),
    );
    expect(classNames.root).toBe(`w-fit ${defaultClassNames.root}`);
    expect(classNames.hidden).toBe(`invisible ${defaultClassNames.hidden}`);
    expect(classNames.range_middle).toBe(
      `rounded-none ${defaultClassNames.range_middle}`,
    );
  });

  it("puts the button variant classes on both navigation buttons", () => {
    const classNames = buildClassNames();

    for (const slot of ["button_previous", "button_next"] as const) {
      expect(classNames[slot]).toBe(
        `nav-button-variant size-(--cell-size) rounded-full p-0 select-none aria-disabled:opacity-40 ${defaultClassNames[slot]}`,
      );
    }
  });

  it("styles the caption label according to the caption layout", () => {
    expect(buildClassNames().caption_label).toBe(
      `font-medium select-none text-sm ${defaultClassNames.caption_label}`,
    );
    expect(buildClassNames({ captionLayout: "dropdown" }).caption_label).toBe(
      `font-medium select-none flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground ${defaultClassNames.caption_label}`,
    );
  });

  it("rounds the first selected day cell, skipping the week number column", () => {
    expect(buildClassNames().day).toContain(
      "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
    );
    const withWeekNumbers = buildClassNames({ showWeekNumber: true }).day;
    expect(withWeekNumbers).toContain(
      "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)",
    );
    expect(withWeekNumbers).not.toContain("[&:first-child");
  });
});
