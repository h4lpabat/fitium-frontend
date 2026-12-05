import type { ReactNode } from "react";

import { DetailItem, type DetailItemProps } from "@/shared/ui/atoms/detail-item";
import { Button } from "@/shared/ui/atoms/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/organisms/dialog";

import {
  useDialogRestoreFocus,
  type DialogFocusProps,
} from "@/shared/hooks/use-dialog-restore-focus";

export type DetailDialogItem = DetailItemProps & { key?: string };

export type DetailDialogProps = DialogFocusProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  /** Pares etiqueta/valor; se pintan en un `<dl>` de dos columnas. */
  items: DetailDialogItem[];
  /** Bloque opcional sobre la lista (p. ej. resumen con badges). */
  summary?: ReactNode;
  /** Acción opcional en el pie, junto a "Cerrar" (p. ej. "Editar"). */
  action?: ReactNode;
  closeLabel?: string;
};

/** Diálogo de solo lectura con los datos de un elemento. */
function DetailDialog({
  open,
  onOpenChange,
  title,
  description,
  items,
  summary,
  action,
  closeLabel = "Cerrar",
  returnFocusTo,
  fallbackFocus,
  onCloseAutoFocus,
}: DetailDialogProps) {
  const handleCloseAutoFocus = useDialogRestoreFocus(open, {
    returnFocusTo,
    fallbackFocus,
    onCloseAutoFocus,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={handleCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {summary}
          <dl className="grid gap-4 sm:grid-cols-2">
            {items.map(({ key, label, value, className }) => (
              <DetailItem
                key={key ?? label}
                label={label}
                value={value}
                className={className}
              />
            ))}
          </dl>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" type="button">
              {closeLabel}
            </Button>
          </DialogClose>
          {action}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { DetailDialog };
