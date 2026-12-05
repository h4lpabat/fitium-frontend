import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { IconTile } from "@/shared/ui/atoms/icon-tile";
import { cn } from "@/shared/utils/utils";

type EntityNameCellProps = {
  icon: LucideIcon;
  name: ReactNode;
  /** Segunda línea (p. ej. la categoría de un producto en móvil). */
  subtitle?: ReactNode;
  /** Clases del subtítulo (p. ej. `sm:hidden`). */
  subtitleClassName?: string;
};

/** Celda «nombre con baldosa de icono» de categorías, planes y productos. */
function EntityNameCell({
  icon,
  name,
  subtitle,
  subtitleClassName,
}: EntityNameCellProps) {
  return (
    <div className="flex items-center gap-3">
      <IconTile icon={icon} className="size-9 rounded-xl [&>svg]:size-4" />
      {subtitle === undefined ? (
        <span className="font-medium text-foreground">{name}</span>
      ) : (
        <div className="min-w-0 space-y-0.5">
          <p className="truncate font-medium text-foreground">{name}</p>
          <p
            className={cn(
              "truncate text-xs text-muted-foreground",
              subtitleClassName,
            )}
          >
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}

export { EntityNameCell, type EntityNameCellProps };
