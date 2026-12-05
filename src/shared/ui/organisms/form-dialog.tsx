import { XIcon } from "lucide-react";

import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import { DiscardChangesDialog } from "@/shared/ui/organisms/discard-changes-dialog";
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

import { useDialogRestoreFocus } from "@/shared/hooks/use-dialog-restore-focus";
import { useFormDialogCloseGuard } from "@/shared/hooks/use-form-dialog-close-guard";
import type { FormDialogProps } from "@/shared/ui/organisms/form-dialog.types";

export type { FormDialogProps };

/**
 * Form dialog shell (create/edit). The page provides the form (RHF) and the
 * mutation; this component handles the header, scrollable body, server
 * error, footer and close policy.
 *
 * Form reset: the dialog does not touch RHF state. Reset it at two moments:
 * on OPEN (to load the entity to edit or the empty values) and on CLOSE
 * (`onClosed`, which discards what was typed). For the reset on open you can
 * use `useResetOnOpen` (`@/shared/hooks/use-reset-on-open`):
 *
 * ```tsx
 * const form = useForm<Values>({ defaultValues: EMPTY });
 * const save = useToastMutation({ mutationFn, errorDisplay: "inline" });
 *
 * useResetOnOpen(open, entity ? toValues(entity) : EMPTY, form.reset);
 *
 * <FormDialog
 *   open={open}
 *   onOpenChange={setOpen}
 *   isDirty={form.formState.isDirty}
 *   errorMessage={save.errorMessage}
 *   onClosed={() => {
 *     form.reset(EMPTY);
 *     save.reset();
 *   }}
 *   ...
 * />
 * ```
 *
 * To know whether there were real changes ignoring whitespace (editing without
 * modifying anything), use `hasChanges` from `@/shared/utils/form/has-changes`.
 */
function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  formId,
  onSubmit,
  children,
  pending,
  isDirty = false,
  submitLabel,
  pendingLabel,
  submitIcon,
  submitDisabled,
  cancelLabel = "Cancelar",
  errorTitle,
  errorMessage,
  onClosed,
  returnFocusTo,
  fallbackFocus,
  onCloseAutoFocus,
}: FormDialogProps) {
  // Same hook order as before the split: focus restore first, close guard next.
  const handleCloseAutoFocus = useDialogRestoreFocus(open, {
    returnFocusTo,
    fallbackFocus,
    onCloseAutoFocus,
  });
  const {
    dialogRef,
    isConfirmOpen,
    setConfirmOpen,
    handleDialogOpenChange,
    blockWhilePending,
    blockClickWhilePending,
    handleDiscardCloseAutoFocus,
    handleDiscardConfirm,
  } = useFormDialogCloseGuard({ open, pending, isDirty, onOpenChange, onClosed });

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        ref={dialogRef}
        showCloseButton={false}
        onCloseAutoFocus={handleCloseAutoFocus}
        onEscapeKeyDown={blockWhilePending}
        onInteractOutside={blockWhilePending}
        aria-busy={pending ? true : undefined}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form id={formId} onSubmit={onSubmit} noValidate>
          <div className="space-y-4 py-2">
            {children}
            <FormErrorAlert
              title={errorTitle}
              message={errorMessage ?? undefined}
            />
          </div>
        </form>

        <DialogFooter>
          <DialogClose asChild onClick={blockClickWhilePending}>
            <Button
              variant="outline"
              type="button"
              aria-disabled={pending ? true : undefined}
            >
              {cancelLabel}
            </Button>
          </DialogClose>
          <SubmitButton
            form={formId}
            pending={pending}
            label={submitLabel}
            pendingLabel={pendingLabel}
            icon={submitIcon}
            disabled={submitDisabled}
          />
        </DialogFooter>

        <DialogClose asChild onClick={blockClickWhilePending}>
          <Button
            variant="ghost"
            className="absolute top-4 right-4"
            size="icon-sm"
            type="button"
            aria-label="Cerrar"
            aria-disabled={pending ? true : undefined}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </DialogClose>
      </DialogContent>

      <DiscardChangesDialog
        open={isConfirmOpen}
        onOpenChange={setConfirmOpen}
        onCloseAutoFocus={handleDiscardCloseAutoFocus}
        onDiscard={handleDiscardConfirm}
      />
    </Dialog>
  );
}

export { FormDialog };
