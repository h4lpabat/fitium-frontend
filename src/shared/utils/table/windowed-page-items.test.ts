import { describe, expect, it } from "vitest";

import { getWindowedPageItems } from "@/shared/utils/table/windowed-page-items";

// Variant used by `DataTable`: threshold 7 and a current±1 window.
describe("getWindowedPageItems", () => {
  it.each([
    [1, 1, [1]],
    [3, 7, [1, 2, 3, 4, 5, 6, 7]],
    [1, 8, [1, 2, "ellipsis", 8]],
    [2, 8, [1, 2, 3, "ellipsis", 8]],
    [3, 8, [1, 2, 3, 4, "ellipsis", 8]],
    [4, 8, [1, "ellipsis", 3, 4, 5, "ellipsis", 8]],
    [7, 8, [1, "ellipsis", 6, 7, 8]],
    [8, 8, [1, "ellipsis", 7, 8]],
    [1, 10, [1, 2, "ellipsis", 10]],
  ])("page %d of %d", (currentPage, totalPages, expected) => {
    expect(getWindowedPageItems(currentPage, totalPages)).toEqual(expected);
  });

  it("returns an empty list when there are no pages", () => {
    expect(getWindowedPageItems(1, 0)).toEqual([]);
  });
});
