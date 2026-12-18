import { Dumbbell } from "lucide-react";

import { cn } from "@/shared/utils/utils";

type BrandLogoProps = {
  className?: string;
};

/** Fitium mark and name, shared by the app header and the login page. */
function BrandLogo({ className }: BrandLogoProps) {
  return (
    <span
      className={cn(
        "flex items-center gap-2 text-sm font-semibold tracking-tight",
        className,
      )}
    >
      <span className="grid size-8 place-items-center rounded-full bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
        <Dumbbell className="size-4" aria-hidden="true" />
      </span>
      Fitium
    </span>
  );
}

export { BrandLogo, type BrandLogoProps };
