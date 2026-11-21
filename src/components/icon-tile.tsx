import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type IconTileProps = {
  icon: LucideIcon;
  className?: string;
};

/** Contenedor de icono decorativo (UI_RULES 7.1). */
function IconTile({ icon: Icon, className }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]",
        className,
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}

export { IconTile };
export type { IconTileProps };
