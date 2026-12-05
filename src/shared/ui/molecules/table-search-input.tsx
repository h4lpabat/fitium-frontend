import { Search } from "lucide-react";

import { Input } from "@/shared/ui/atoms/input";
import { cn } from "@/shared/utils/utils";

type TableSearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  /** Nombre accesible (no hay label visible, UI_RULES 11). */
  label: string;
  placeholder: string;
  /** Clases del contenedor (por defecto `w-full sm:w-56`). */
  className?: string;
};

/** Búsqueda de tabla con lupa (UI_RULES 7.11). */
function TableSearchInput({
  value,
  onChange,
  label,
  placeholder,
  className,
}: TableSearchInputProps) {
  return (
    <div className={cn("relative w-full sm:w-56", className)}>
      <Search
        className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="pl-9"
      />
    </div>
  );
}

export { TableSearchInput, type TableSearchInputProps };
