import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/utils/utils";

type IconTileProps = {
  icon: LucideIcon;
  /** `md` (por defecto): 40px, para tarjetas. `sm`: 36px, para celdas de tabla. */
  size?: "sm" | "md";
  className?: string;
};

const TILE_SIZES = {
  md: { tile: "size-10 rounded-2xl", icon: "size-5" },
  sm: { tile: "size-9 rounded-xl", icon: "size-4" },
} as const;

/** Contenedor de icono decorativo (UI_RULES 7.1). */
function IconTile({ icon: Icon, size = "md", className }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]",
        TILE_SIZES[size].tile,
        className,
      )}
    >
      <Icon className={TILE_SIZES[size].icon} />
    </span>
  );
}

export { IconTile };
export type { IconTileProps };
