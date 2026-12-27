import { useEffect, useRef, type FocusEvent } from "react";

/**
 * Sends the focus to `getFallback` when the focused control disappears with
 * the content (a row that no longer matches the filter, a button that removes
 * itself). Otherwise the keyboard would start again from the top of the page.
 * Spread the returned handlers on the container.
 */
export function useLostFocusFallback(getFallback: () => HTMLElement | null) {
  const focusedElementRef = useRef<Element | null>(null);

  // After every render: only a render can remove the focused control.
  useEffect(() => {
    const focusedElement = focusedElementRef.current;
    if (!focusedElement || focusedElement.isConnected) return;

    focusedElementRef.current = null;
    if (document.activeElement === document.body) {
      getFallback()?.focus({ preventScroll: true });
    }
  });

  return {
    onFocus: (event: FocusEvent<HTMLElement>) => {
      // Menus are portalled: their focus reaches here but is not the list's.
      if (event.currentTarget.contains(event.target)) {
        focusedElementRef.current = event.target;
      }
    },
    onBlur: () => {
      focusedElementRef.current = null;
    },
  };
}
