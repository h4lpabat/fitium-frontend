import { Ban, CheckCircle2, Pencil } from "lucide-react";

import type { Category } from "@/api/category.api";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

import type { CategoryTableMeta } from "./category.features";

function CategoryActionsCell({
  category,
  meta,
}: {
  category: Category;
  meta?: CategoryTableMeta;
}) {
  return (
    <div className="flex justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={`Editar ${category.name}`}
        onClick={(event) =>
          meta?.onEditCategory(category, event.currentTarget)
        }
      >
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className={cn(
          "rounded-full",
          category.status
            ? "text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            : "text-muted-foreground hover:bg-success/10 hover:text-success",
        )}
        aria-label={
          category.status
            ? `Desactivar ${category.name}`
            : `Activar ${category.name}`
        }
        disabled={meta?.isStatusChangeDisabled}
        onClick={(event) =>
          meta?.onChangeCategoryStatus(category, event.currentTarget)
        }
      >
        {category.status ? (
          <Ban aria-hidden="true" />
        ) : (
          <CheckCircle2 aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}

export { CategoryActionsCell };
