import { Link } from "react-router-dom";

import { RetryButton } from "@/shared/ui/molecules/retry-button";
import type { CategoriesStatus } from "@/features/products/types/product-form";

type CategoriesStatusNoticeProps = {
  status: CategoriesStatus;
  isEmpty: boolean;
  /** Focus target when the retry replaces the error with the select. */
  selectId: string;
};

/** Loading, error or empty notice under the category select. */
function CategoriesStatusNotice({
  status,
  isEmpty,
  selectId,
}: CategoriesStatusNoticeProps) {
  if (status.isLoading) {
    return (
      <p role="status" className="text-xs leading-relaxed text-muted-foreground">
        Cargando categorías…
      </p>
    );
  }

  if (status.isError) {
    return (
      <div className="flex flex-wrap items-center gap-2" role="alert">
        <p className="text-xs leading-relaxed text-destructive">
          No se pudieron cargar las categorías.
        </p>
        <RetryButton
          variant="outline"
          size="sm"
          onRetry={status.onRetry}
          isRetrying={status.isRetrying}
          focusTarget={selectId}
        />
      </div>
    );
  }

  if (isEmpty) {
    return (
      <p className="text-xs leading-relaxed text-muted-foreground">
        No hay categorías activas disponibles.{" "}
        <Link
          to="/categorias"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Crea una categoría
        </Link>{" "}
        para continuar.
      </p>
    );
  }

  return null;
}

export { CategoriesStatusNotice };
