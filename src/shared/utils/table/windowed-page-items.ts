import type { PageItem } from "@/shared/utils/table/pagination";

/**
 * Paginator items for `DataTable`: up to 7 pages are all shown; with more,
 * the first and last pages plus a current±1 window, with ellipses between.
 *
 * Kept apart from `getPageItems` (threshold 5, stable size) so `DataTable`
 * keeps its current behavior.
 */
export function getWindowedPageItems(
  currentPage: number,
  totalPages: number,
): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pageItems: PageItem[] = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) pageItems.push("ellipsis");
  for (let page = windowStart; page <= windowEnd; page += 1) {
    pageItems.push(page);
  }
  if (windowEnd < totalPages - 1) pageItems.push("ellipsis");
  pageItems.push(totalPages);

  return pageItems;
}
