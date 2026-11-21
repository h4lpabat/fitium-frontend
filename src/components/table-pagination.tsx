import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

type PageItem = number | "ellipsis";

type TablePaginationProps = {
  currentPage: number;
  pageCount: number;
  pageItems: PageItem[];
  rangeStart: number;
  rangeEnd: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
};

function TablePagination({
  currentPage,
  pageCount,
  pageItems,
  rangeStart,
  rangeEnd,
  total,
  onPageChange,
  className,
}: TablePaginationProps) {
  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= pageCount;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 bg-muted/30 px-4 py-3",
        className,
      )}
    >
      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="text-sm text-muted-foreground"
      >
        Mostrando{" "}
        <span className="tabular-nums">
          {rangeStart}–{rangeEnd}
        </span>{" "}
        de <span className="tabular-nums">{total}</span>
      </p>

      {pageCount > 1 ? (
        <Pagination className="mx-0 w-auto justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                aria-disabled={isFirstPage}
                tabIndex={isFirstPage ? -1 : undefined}
                className={cn(
                  isFirstPage && "pointer-events-none opacity-40",
                )}
                onClick={() => {
                  if (!isFirstPage) {
                    onPageChange(currentPage - 1);
                  }
                }}
              />
            </PaginationItem>

            {pageItems.map((item, index) =>
              item === "ellipsis" ? (
                <PaginationItem key={`ellipsis-${index}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={item}>
                  <PaginationLink
                    isActive={item === currentPage}
                    aria-label={`Ir a la página ${item}`}
                    onClick={() => {
                      if (item !== currentPage) {
                        onPageChange(item);
                      }
                    }}
                  >
                    {item}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}

            <PaginationItem>
              <PaginationNext
                aria-disabled={isLastPage}
                tabIndex={isLastPage ? -1 : undefined}
                className={cn(
                  isLastPage && "pointer-events-none opacity-40",
                )}
                onClick={() => {
                  if (!isLastPage) {
                    onPageChange(currentPage + 1);
                  }
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      ) : null}
    </div>
  );
}

export { TablePagination, type PageItem };
