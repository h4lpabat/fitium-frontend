import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { IconTile } from "@/shared/ui/atoms/icon-tile";

type EntityNameCellProps = {
  icon: LucideIcon;
  name: ReactNode;
};

/** Celda «nombre con baldosa de icono» de categorías, planes y productos. */
function EntityNameCell({ icon, name }: EntityNameCellProps) {
  return (
    <div className="flex items-center gap-3">
      <IconTile icon={icon} className="size-9 rounded-xl [&>svg]:size-4" />
      <span className="font-medium text-foreground">{name}</span>
    </div>
  );
}

export { EntityNameCell, type EntityNameCellProps };
