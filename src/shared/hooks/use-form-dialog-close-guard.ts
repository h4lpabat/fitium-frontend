import { useEffect, useRef, useState, type MouseEvent } from "react";

export type UseFormDialogCloseGuardOptions = {
  open: boolean;
  /** Submission in progress: blocks every way of closing. */
  pending: boolean;
  /** Unsaved changes: closing asks for confirmation first. */
  isDirty: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called every time the dialog goes from open to closed. */
  onClosed?: () => void;
};

/**
 * Close policy of `FormDialog`: blocks closing while pending, asks before
 * discarding unsaved changes, calls `onClosed` on every open -> closed
 * transition, and restores focus when the discard confirmation closes.
 */
export function useFormDialogCloseGuard({
  open,
  pending,
  isDirty,
  onOpenChange,
  onClosed,
}: UseFormDialogCloseGuardOptions) {
  const [isConfirmOpen, setConfirmOpen] = useState(false);
  const discardingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Form element that had focus when the confirmation was requested.
  const focusBeforeConfirmRef = useRef<HTMLElement | null>(null);

  const onClosedRef = useRef(onClosed);
  useEffect(() => {
    onClosedRef.current = onClosed;
  });

  const wasOpenRef = useRef(open);
  useEffect(() => {
    if (wasOpenRef.current && !open) {
      setConfirmOpen(false);
      onClosedRef.current?.();
    }
    wasOpenRef.current = open;
  }, [open]);

  function requestClose() {
    if (pending) {
      return;
    }
    if (isDirty) {
      const active = document.activeElement;
      focusBeforeConfirmRef.current =
        active instanceof HTMLElement && dialogRef.current?.contains(active)
          ? active
          : null;
      setConfirmOpen(true);
      return;
    }
    onOpenChange(false);
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      onOpenChange(true);
    } else {
      requestClose();
    }
  }

  function blockWhilePending(event: Event) {
    if (pending) {
      event.preventDefault();
    }
  }

  function blockClickWhilePending(event: MouseEvent) {
    if (pending) {
      event.preventDefault();
    }
  }

  function handleDiscardCloseAutoFocus(event: Event) {
    // When discarding, the parent dialog returns focus to the trigger.
    if (discardingRef.current) {
      event.preventDefault();
      discardingRef.current = false;
      return;
    }
    // «Seguir editando»: focus goes back to the form (the AlertDialog has no
    // trigger and would otherwise land on <body>).
    event.preventDefault();
    const previous = focusBeforeConfirmRef.current;
    focusBeforeConfirmRef.current = null;
    if (previous?.isConnected) {
      previous.focus();
    } else {
      dialogRef.current?.focus();
    }
  }

  function handleDiscardConfirm() {
    discardingRef.current = true;
    onOpenChange(false);
  }

  return {
    dialogRef,
    isConfirmOpen,
    setConfirmOpen,
    handleDialogOpenChange,
    blockWhilePending,
    blockClickWhilePending,
    handleDiscardCloseAutoFocus,
    handleDiscardConfirm,
  };
}
