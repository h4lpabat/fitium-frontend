import { useSyncExternalStore } from "react";

const THEME_STORAGE_KEY = "fitium-theme";
const themeListeners = new Set<() => void>();

function subscribeToTheme(listener: () => void) {
  themeListeners.add(listener);
  // Fired only by changes made in other tabs.
  window.addEventListener("storage", listener);
  return () => {
    themeListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Dark by default: only a stored "light" choice turns it off. */
function getIsDarkTheme() {
  return localStorage.getItem(THEME_STORAGE_KEY) !== "light";
}

function setIsDarkTheme(isDark: boolean) {
  localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
  themeListeners.forEach((notifyListener) => notifyListener());
}

/** Chosen theme, shared by every control that shows or changes it. */
function useTheme() {
  const isDark = useSyncExternalStore(subscribeToTheme, getIsDarkTheme);

  return { isDark, setIsDark: setIsDarkTheme };
}

export { useTheme };
