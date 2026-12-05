import { Ban, CheckCircle2, Pencil } from "lucide-react";

import { Button } from "@/shared/ui/atoms/button";
import { cn } from "@/shared/utils/utils";

type EditStatusRowActionsProps = {
  /** Nombre de la fila, para «Editar X» / «Desactivar X» / «Activar X». */
  name: string;
  active: boolean;
  /** Recibe el botón pulsado para devolverle el foco al cerrar el diálogo. */
  onEdit: (trigger: HTMLElement) => void;
  onToggleStatus: (trigger: HTMLElement) => void;
  /**
   * Bloquea el cambio de estado (p. ej. mientras la lista se recarga) con
   * `aria-disabled`: el botón sigue enfocable y anunciado, pero no actúa.
   */
  statusChangeDisabled?: boolean;
};

/** Acciones por fila «editar + activar/desactivar» (categorías y planes). */
function EditStatusRowActions({
  name,
  active,
  onEdit,
  onToggleStatus,
  statusChangeDisabled = false,
}: EditStatusRowActionsProps) {
  return (
    <div className="flex justify-end gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={`Editar ${name}`}
        onClick={(event) => onEdit(event.currentTarget)}
      >
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className={cn(
          "rounded-full text-muted-foreground",
          active
            ? "hover:bg-destructive/10 hover:text-destructive"
            : "hover:bg-success/10 hover:text-success",
          statusChangeDisabled && "cursor-not-allowed opacity-50",
        )}
        aria-label={active ? `Desactivar ${name}` : `Activar ${name}`}
        aria-disabled={statusChangeDisabled || undefined}
        onClick={(event) => {
          if (statusChangeDisabled) return;
          onToggleStatus(event.currentTarget);
        }}
      >
        {active ? (
          <Ban aria-hidden="true" />
        ) : (
          <CheckCircle2 aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}

export { EditStatusRowActions, type EditStatusRowActionsProps };
