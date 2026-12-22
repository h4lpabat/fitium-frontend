/**
 * Callback ref that moves the focus to content that replaces a form, so keyboard
 * and screen reader users are not left on a removed control. Being a module
 * constant, React calls it only when the element appears.
 */
function focusOnAttach(element: HTMLElement | null): void {
  element?.focus();
}

/** Visible focus indicator for the focused message. */
const FOCUS_TARGET_CLASS_NAME =
  "outline-none focus-visible:ring-3 focus-visible:ring-ring";

export { FOCUS_TARGET_CLASS_NAME, focusOnAttach };
