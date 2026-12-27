import { vi } from "vitest";

type WidthChangeListener = (event: { matches: boolean }) => void;

/**
 * Replaces `matchMedia` and returns a function that announces whether the
 * window now reaches the width of the full navigation bar (Tailwind `xl`).
 */
function mockWideScreenChanges() {
  const listeners = new Set<WidthChangeListener>();

  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: false,
        media: query,
        addEventListener: (_type: string, listener: WidthChangeListener) => {
          if (query === "(min-width: 80rem)") listeners.add(listener);
        },
        removeEventListener: (_type: string, listener: WidthChangeListener) => {
          listeners.delete(listener);
        },
      }) as unknown as MediaQueryList,
  );

  return (isWideScreen: boolean) =>
    listeners.forEach((notifyListener) =>
      notifyListener({ matches: isWideScreen }),
    );
}

export { mockWideScreenChanges };
