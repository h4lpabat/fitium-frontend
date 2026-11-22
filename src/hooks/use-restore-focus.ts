import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

/** Elemento, ref o función que se evalúa en el momento de devolver el foco. */
export type FocusTarget =
  | HTMLElement
  | null
  | undefined
  | RefObject<HTMLElement | null>
  | (() => HTMLElement | null | undefined);

export type UseRestoreFocusOptions = {
  /**
   * Destino si el disparador ya no existe o no puede recibir el foco (p. ej.
   * la fila desapareció tras desactivar). Si tampoco sirve, se usa el
   * contenido principal (`#contenido-principal` o `<main>`), nunca el `<body>`.
   */
  fallback?: FocusTarget;
};

export function resolveFocusTarget(target: FocusTarget): HTMLElement | null {
  if (!target) {
    return null;
  }
  if (typeof target === "function") {
    return target() ?? null;
  }
  if (target instanceof HTMLElement) {
    return target;
  }
  return target.current;
}

function canReceiveFocus(element: HTMLElement | null): element is HTMLElement {
  if (!element || !element.isConnected) {
    return false;
  }
  if (element.matches(":disabled") || element.closest("[inert]")) {
    return false;
  }
  return true;
}

function tryFocus(element: HTMLElement | null): boolean {
  if (!canReceiveFocus(element)) {
    return false;
  }
  element.focus({ preventScroll: false });
  return document.activeElement === element;
}

function getMainContent(): HTMLElement | null {
  const main =
    document.getElementById("contenido-principal") ??
    document.querySelector<HTMLElement>("main, [role='main']");

  if (main && !main.hasAttribute("tabindex")) {
    // Enfocable por programa sin entrar en el orden de tabulación.
    main.tabIndex = -1;
  }
  return main;
}

/**
 * Guarda el disparador de un diálogo y le devuelve el foco al cerrarse.
 *
 * Uso: `remember(trigger)` al abrir y `restore` como `onCloseAutoFocus`
 * (anula el foco por defecto de Radix, que caería al `<body>` si el
 * disparador desapareció).
 */
export function useRestoreFocus({ fallback }: UseRestoreFocusOptions = {}) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const fallbackRef = useRef(fallback);
  useLayoutEffect(() => {
    fallbackRef.current = fallback;
  });

  const remember = useCallback((element?: HTMLElement | null) => {
    if (element !== undefined) {
      triggerRef.current = element;
      return;
    }
    const active = document.activeElement;
    triggerRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null;
  }, []);

  const restore = useCallback((event?: Event) => {
    event?.preventDefault();

    if (tryFocus(triggerRef.current)) {
      return;
    }
    if (tryFocus(resolveFocusTarget(fallbackRef.current))) {
      return;
    }
    tryFocus(getMainContent());
  }, []);

  return { remember, restore };
}
