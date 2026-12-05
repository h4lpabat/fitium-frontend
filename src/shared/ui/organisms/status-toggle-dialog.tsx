import type { QueryKey } from "@tanstack/react-query";
import { Ban, CheckCircle2, Loader2 } from "lucide-react";

import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/shared/ui/organisms/alert-dialog";
import {
  useStatusToggleConfirmation,
  type StatusToggleItem,
  type StatusToggleTextByAction,
} from "@/shared/hooks/use-status-toggle-confirmation";
import type { StatusToggleEntity } from "@/shared/utils/status-toggle-copy";

import {
  useDialogRestoreFocus,
  type DialogFocusProps,
} from "@/shared/hooks/use-dialog-restore-focus";

export type { StatusToggleEntity, StatusToggleItem };

export type StatusToggleDialogProps = DialogFocusProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Item to change. If the page sets it to `null` on close, the dialog keeps
   * the last one so the text does not go blank during the exit animation.
   */
  item: StatusToggleItem | null;
  entity: StatusToggleEntity;
  /** Description under the dialog title. */
  descriptions: StatusToggleTextByAction;
  /** Description of the success toast. */
  successDescriptions: StatusToggleTextByAction;
  /** List refreshed after any outcome. */
  queryKey: QueryKey;
  /** Real status on the server; `null` if it no longer exists. */
  getCurrentStatus: (id: string) => Promise<boolean | null>;
  /** Endpoint that flips the status. */
  toggleStatus: (id: string) => Promise<unknown>;
  /** Translates the error (e.g. `getCategoryErrorMessage`). */
  getErrorMessage?: (error: unknown, fallback: string) => string;
  errorFallback?: string;
};

const DEFAULT_ERROR_FALLBACK =
  "No se pudo cambiar el estado. Inténtalo de nuevo.";

/**
 * Activate/deactivate confirmation. Before sending it re-reads the real
 * status (`useStatusToggleConfirmation`), so "Desactivar" never ends up
 * activating.
 *
 * Message policy: success and "no change" use a toast (the dialog closes);
 * the error is shown only inside the dialog, which stays open.
 */
function StatusToggleDialog({
  open,
  onOpenChange,
  item,
  entity,
  descriptions,
  successDescriptions,
  queryKey,
  getCurrentStatus,
  toggleStatus,
  getErrorMessage,
  errorFallback = DEFAULT_ERROR_FALLBACK,
  returnFocusTo,
  fallbackFocus,
  onCloseAutoFocus,
}: StatusToggleDialogProps) {
  const handleCloseAutoFocus = useDialogRestoreFocus(open, {
    returnFocusTo,
    fallbackFocus,
    onCloseAutoFocus,
  });

  const { shownItem, isDeactivating, copy, pending, errorMessage, confirm } =
    useStatusToggleConfirmation({
      open,
      onOpenChange,
      item,
      entity,
      successDescriptions,
      queryKey,
      getCurrentStatus,
      toggleStatus,
      getErrorMessage,
      errorFallback,
    });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && pending) {
          return;
        }
        onOpenChange(nextOpen);
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={handleCloseAutoFocus}
        onEscapeKeyDown={(event) => {
          if (pending) {
            event.preventDefault();
          }
        }}
        aria-busy={pending ? true : undefined}
      >
        <AlertDialogHeader>
          <AlertDialogMedia
            className={isDeactivating ? undefined : "bg-success/10 text-success"}
          >
            {isDeactivating ? (
              <Ban aria-hidden="true" />
            ) : (
              <CheckCircle2 aria-hidden="true" />
            )}
          </AlertDialogMedia>
          <AlertDialogTitle>{copy.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {isDeactivating ? descriptions.deactivate : descriptions.activate}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <p className="text-sm text-balance">
          {copy.questionStart}{" "}
          <span className="font-semibold">{shownItem?.name}</span>?
        </p>

        <FormErrorAlert
          title="No pudimos cambiar el estado"
          message={errorMessage}
        />

        <AlertDialogFooter>
          <AlertDialogCancel
            aria-disabled={pending ? true : undefined}
            className={pending ? "opacity-50" : undefined}
            onClick={(event) => {
              if (pending) {
                event.preventDefault();
              }
            }}
          >
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            variant={isDeactivating ? "destructive" : "default"}
            disabled={!shownItem}
            aria-disabled={pending ? true : undefined}
            aria-busy={pending ? true : undefined}
            className={pending ? "opacity-50" : undefined}
            onClick={(event) => {
              event.preventDefault();
              confirm();
            }}
          >
            {pending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : isDeactivating ? (
              <Ban aria-hidden="true" />
            ) : (
              <CheckCircle2 aria-hidden="true" />
            )}
            {pending ? "Guardando…" : copy.actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { StatusToggleDialog };
