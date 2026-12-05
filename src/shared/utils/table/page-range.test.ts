import { describe, expect, it } from "vitest";

import { getPageRange } from "@/shared/utils/table/page-range";

describe("getPageRange", () => {
  it("computes the visible range of the requested page", () => {
    expect(
      getPageRange({
        requestedPageIndex: 1,
        pageSize: 10,
        totalCount: 25,
        pageCount: 3,
      }),
    ).toEqual({
      pageIndex: 1,
      currentPage: 2,
      pageCount: 3,
      rangeStart: 11,
      rangeEnd: 20,
    });
  });

  it("caps the last range at the total count", () => {
    expect(
      getPageRange({
        requestedPageIndex: 2,
        pageSize: 10,
        totalCount: 25,
        pageCount: 3,
      }),
    ).toMatchObject({ currentPage: 3, rangeStart: 21, rangeEnd: 25 });
  });

  it("clamps a page index beyond the last page", () => {
    expect(
      getPageRange({
        requestedPageIndex: 9,
        pageSize: 10,
        totalCount: 15,
        pageCount: 2,
      }),
    ).toEqual({
      pageIndex: 1,
      currentPage: 2,
      pageCount: 2,
      rangeStart: 11,
      rangeEnd: 15,
    });
  });

  it("keeps at least one page and an empty range without rows", () => {
    expect(
      getPageRange({
        requestedPageIndex: 0,
        pageSize: 10,
        totalCount: 0,
        pageCount: 0,
      }),
    ).toEqual({
      pageIndex: 0,
      currentPage: 1,
      pageCount: 1,
      rangeStart: 0,
      rangeEnd: 0,
    });
  });
});
