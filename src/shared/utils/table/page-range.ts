export type PageRangeInput = {
  /** Zero-based page index requested by the table state. */
  requestedPageIndex: number;
  pageSize: number;
  /** Rows after filtering. */
  totalCount: number;
  /** Raw page count; raised to at least 1. */
  pageCount: number;
};

export type PageRange = {
  /** Zero-based page index, clamped to the last page. */
  pageIndex: number;
  /** One-based page number. */
  currentPage: number;
  pageCount: number;
  /** One-based first visible row; 0 without rows. */
  rangeStart: number;
  /** One-based last visible row. */
  rangeEnd: number;
};

/** Visible page and row range shown by the table footer. */
export function getPageRange({
  requestedPageIndex,
  pageSize,
  totalCount,
  pageCount: rawPageCount,
}: PageRangeInput): PageRange {
  const pageCount = Math.max(1, rawPageCount);
  const pageIndex = Math.min(requestedPageIndex, pageCount - 1);

  return {
    pageIndex,
    currentPage: pageIndex + 1,
    pageCount,
    rangeStart: totalCount === 0 ? 0 : pageIndex * pageSize + 1,
    rangeEnd: Math.min((pageIndex + 1) * pageSize, totalCount),
  };
}
