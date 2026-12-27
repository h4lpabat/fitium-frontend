/**
 * Navigation state for a screen that only updates its own address: the layout
 * must not move the focus (and the scroll) to the page title.
 */
export const KEEP_FOCUS_STATE = { keepsFocus: true } as const;

export function shouldKeepFocus(navigationState: unknown): boolean {
  return (
    typeof navigationState === "object" &&
    navigationState !== null &&
    "keepsFocus" in navigationState &&
    navigationState.keepsFocus === true
  );
}
