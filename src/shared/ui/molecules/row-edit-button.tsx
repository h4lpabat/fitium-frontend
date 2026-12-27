import { Pencil } from "lucide-react";

import { Button } from "@/shared/ui/atoms/button";

type RowEditButtonProps = {
  /** Accessible name, e.g. "Editar Ana Pérez". */
  label: string;
  /** Receives the button to return focus to it when the dialog closes. */
  onEdit: (trigger: HTMLElement) => void;
};

/**
 * Direct edit of a dense table row: from `lg`, on hover or focus of the row
 * (always visible where there is a touch screen). Below, the row menu has it.
 */
function RowEditButton({ label, onEdit }: RowEditButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="text-muted-foreground group-focus-within/row:opacity-100 group-hover/row:opacity-100 max-lg:hidden [@media(hover:hover)_and_(not_(any-pointer:coarse))]:opacity-0"
      aria-label={label}
      onClick={(event) => onEdit(event.currentTarget)}
    >
      <Pencil aria-hidden="true" />
    </Button>
  );
}

export { RowEditButton, type RowEditButtonProps };
