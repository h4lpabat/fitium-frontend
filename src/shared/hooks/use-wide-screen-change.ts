import { useEffect, useEffectEvent } from "react";

/** Tailwind `xl`: from this width the full navigation bar fits. */
const WIDE_SCREEN_QUERY = "(min-width: 80rem)";

/** Calls `onWideScreenChange` when the window crosses the width of the full navigation bar. */
function useWideScreenChange(
  onWideScreenChange: (isWideScreen: boolean) => void,
) {
  const handleWideScreenChange = useEffectEvent(onWideScreenChange);

  useEffect(() => {
    const wideScreen = window.matchMedia(WIDE_SCREEN_QUERY);
    const handleWidthChange = (event: MediaQueryListEvent) =>
      handleWideScreenChange(event.matches);

    wideScreen.addEventListener("change", handleWidthChange);
    return () => wideScreen.removeEventListener("change", handleWidthChange);
  }, []);
}

export { useWideScreenChange };
