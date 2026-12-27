import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BucketAxisLabels } from "./bucket-axis-labels";

const period = { startDate: "2026-12-01", endDate: "2026-12-30" };
const bucketDates = Array.from(
  { length: 30 },
  (_, index) => `2026-12-${String(index + 1).padStart(2, "0")}`,
);

describe("BucketAxisLabels", () => {
  it("shows fewer dates on phones, always with the first and the last", () => {
    const { container } = render(
      <BucketAxisLabels bucketDates={bucketDates} period={period} />,
    );
    const [phoneAxis, wideAxis] = [...container.children];
    const getLabels = (axis: Element) =>
      [...axis.children].map((label) => label.textContent);

    expect(phoneAxis).toHaveClass("sm:hidden");
    expect(getLabels(phoneAxis)).toHaveLength(4);
    expect(getLabels(phoneAxis)[0]).toBe("1 dic");
    expect(getLabels(phoneAxis).at(-1)).toBe("30 dic");

    expect(wideAxis).toHaveClass("max-sm:hidden");
    expect(getLabels(wideAxis)).toHaveLength(6);
  });
});
