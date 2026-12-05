import { act, renderHook } from "@testing-library/react";
import type { MouseEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  useFormDialogCloseGuard,
  type UseFormDialogCloseGuardOptions,
} from "@/shared/hooks/use-form-dialog-close-guard";

type HookProps = Partial<UseFormDialogCloseGuardOptions>;

function renderGuard(initialProps: HookProps = {}) {
  const onOpenChange = vi.fn();
  const onClosed = vi.fn();
  const view = renderHook(
    (props: HookProps) =>
      useFormDialogCloseGuard({
        open: true,
        pending: false,
        isDirty: false,
        onOpenChange,
        onClosed,
        ...props,
      }),
    { initialProps },
  );
  return { ...view, onOpenChange, onClosed };
}

function mountDialogWithField(dialogRef: { current: HTMLDivElement | null }) {
  const dialog = document.createElement("div");
  dialog.tabIndex = -1;
  const field = document.createElement("input");
  dialog.append(field);
  document.body.append(dialog);
  dialogRef.current = dialog;
  return { dialog, field };
}

function createCancelableEvent() {
  return new Event("focus", { cancelable: true });
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useFormDialogCloseGuard", () => {
  it("closes right away when there are no unsaved changes", () => {
    const { result, onOpenChange } = renderGuard();

    act(() => result.current.handleDialogOpenChange(false));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.isConfirmOpen).toBe(false);
  });

  it("forwards opening requests", () => {
    const { result, onOpenChange } = renderGuard({ isDirty: true });

    act(() => result.current.handleDialogOpenChange(true));

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(result.current.isConfirmOpen).toBe(false);
  });

  it("asks for confirmation instead of closing when dirty", () => {
    const { result, onOpenChange } = renderGuard({ isDirty: true });

    act(() => result.current.handleDialogOpenChange(false));

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(result.current.isConfirmOpen).toBe(true);
  });

  it("ignores close requests while pending", () => {
    const { result, onOpenChange } = renderGuard({ pending: true, isDirty: true });

    act(() => result.current.handleDialogOpenChange(false));

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(result.current.isConfirmOpen).toBe(false);
  });

  it("blocks Escape, outside clicks and close buttons only while pending", () => {
    const { result, rerender } = renderGuard({ pending: true });
    const blockedEvent = createCancelableEvent();
    const preventClick = vi.fn();

    result.current.blockWhilePending(blockedEvent);
    result.current.blockClickWhilePending({
      preventDefault: preventClick,
    } as unknown as MouseEvent);
    expect(blockedEvent.defaultPrevented).toBe(true);
    expect(preventClick).toHaveBeenCalledTimes(1);

    rerender({ pending: false });
    const freeEvent = createCancelableEvent();
    result.current.blockWhilePending(freeEvent);
    result.current.blockClickWhilePending({
      preventDefault: preventClick,
    } as unknown as MouseEvent);
    expect(freeEvent.defaultPrevented).toBe(false);
    expect(preventClick).toHaveBeenCalledTimes(1);
  });

  it("calls onClosed and closes the confirmation when open turns false", () => {
    const { result, rerender, onClosed } = renderGuard({ isDirty: true });
    act(() => result.current.handleDialogOpenChange(false));
    expect(result.current.isConfirmOpen).toBe(true);

    rerender({ open: false, isDirty: true });

    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(result.current.isConfirmOpen).toBe(false);
  });

  it("does not call onClosed while it stays open", () => {
    const { rerender, onClosed } = renderGuard();

    rerender({ isDirty: true });

    expect(onClosed).not.toHaveBeenCalled();
  });

  it("returns focus to the form field after «Seguir editando»", () => {
    const { result } = renderGuard({ isDirty: true });
    const { field } = mountDialogWithField(result.current.dialogRef);
    field.focus();

    act(() => result.current.handleDialogOpenChange(false));
    field.blur();
    const closeEvent = createCancelableEvent();
    act(() => result.current.handleDiscardCloseAutoFocus(closeEvent));

    expect(closeEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(field);
  });

  it("focuses the dialog when the remembered field is gone", () => {
    const { result } = renderGuard({ isDirty: true });
    const { dialog, field } = mountDialogWithField(result.current.dialogRef);
    field.focus();

    act(() => result.current.handleDialogOpenChange(false));
    field.remove();
    act(() => result.current.handleDiscardCloseAutoFocus(createCancelableEvent()));

    expect(document.activeElement).toBe(dialog);
  });

  it("closes the form and leaves focus to the parent after discarding", () => {
    const { result, onOpenChange } = renderGuard({ isDirty: true });
    const { field } = mountDialogWithField(result.current.dialogRef);
    const outside = document.createElement("button");
    document.body.append(outside);
    field.focus();

    act(() => result.current.handleDialogOpenChange(false));
    act(() => result.current.handleDiscardConfirm());
    outside.focus();
    const closeEvent = createCancelableEvent();
    act(() => result.current.handleDiscardCloseAutoFocus(closeEvent));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(closeEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(outside);
  });
});
