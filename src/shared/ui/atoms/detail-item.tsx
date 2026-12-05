import type { ReactNode } from "react";

import { cn } from "@/shared/utils/utils";

type DetailItemProps = {
  label: string;
  value: ReactNode;
  className?: string;
};

/** Par etiqueta/valor; debe usarse dentro de un `<dl>`. */
function DetailItem({ label, value, className }: DetailItemProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

export { DetailItem };
export type { DetailItemProps };
