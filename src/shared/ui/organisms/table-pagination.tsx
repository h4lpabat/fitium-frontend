import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/shared/ui/molecules/pagination";
import { cn } from "@/shared/utils/utils";

type PageItem = number | "ellipsis";

type TablePaginationProps = {
  currentPage: number;
  pageCount: number;
  pageItems: PageItem[];
  rangeStart: number;
  rangeEnd: number;
  total: number;
  onPageChange: (page: number) => void;
  /**
   * Si es `true` (por defecto), el rango «Mostrando X–Y de N» es una región
   * viva. Pásalo a `false` cuando la página ya anuncia el recuento con
   * `TableStatus`, para que el lector de pantalla no lo oiga dos veces.
   */
  announce?: boolean;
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
  announce = true,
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
        data-slot="table-range"
        role={announce ? "status" : undefined}
        aria-live={announce ? "polite" : undefined}
        aria-atomic={announce ? "true" : undefined}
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

            <PaginationItem className="px-1 text-sm text-muted-foreground tabular-nums sm:hidden">
              Página {currentPage} de {pageCount}
            </PaginationItem>

            {pageItems.map((item, index) =>
              item === "ellipsis" ? (
                <PaginationItem key={`ellipsis-${index}`} className="max-sm:hidden">
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={item} className="max-sm:hidden">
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
