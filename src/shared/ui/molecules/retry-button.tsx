import { RotateCcw } from "lucide-react";
import {
  useEffect,
  useRef,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";

import { Button } from "@/shared/ui/atoms/button";
import { Spinner } from "@/shared/ui/atoms/spinner";
import { cn } from "@/shared/utils/utils";

/** Destino del foco: id de un elemento o función que lo devuelve. */
type RetryFocusTarget = string | (() => HTMLElement | null);

type RetryButtonProps = Omit<
  ComponentProps<typeof Button>,
  "onClick" | "disabled" | "asChild" | "children"
> & {
  /**
   * Relanza la carga (p. ej. `() => refetch()`). Si devuelve una promesa, el
   * botón ignora nuevos clics hasta que se resuelva, además de `isRetrying`.
   */
  onRetry: () => unknown;
  /** `true` mientras la carga está en curso (p. ej. `isFetching`). */
  isRetrying: boolean;
  /**
   * Adónde mover el foco cuando el botón desaparece porque la carga terminó
   * (la región o el encabezado de la lista recién cargada). Si no existe, se
   * usa el primer `h1` de la página. Si el elemento no es enfocable se le
   * añade `tabindex="-1"`.
   */
  focusTarget?: RetryFocusTarget;
  /** Texto del botón. Por defecto «Reintentar». */
  children?: ReactNode;
  /** Mensaje anunciado en la región viva mientras carga. Por defecto «Cargando…». */
  loadingMessage?: string;
};

const NATIVELY_FOCUSABLE = "a[href], button, input, select, textarea, summary";

function resolveFocusTarget(target?: RetryFocusTarget): HTMLElement | null {
  const element =
    typeof target === "function"
      ? target()
      : target
        ? document.getElementById(target)
        : null;

  if (element?.isConnected) return element;

  return (
    document.querySelector<HTMLElement>("main h1") ??
    document.querySelector<HTMLElement>("h1")
  );
}

function focusElement(element: HTMLElement) {
  if (!element.hasAttribute("tabindex") && !element.matches(NATIVELY_FOCUSABLE)) {
    element.setAttribute("tabindex", "-1");
  }
  element.focus();
}

function isFocusLost() {
  const active = document.activeElement;
  return !active || active === document.body || !active.isConnected;
}

/**
 * Botón «Reintentar» accesible para estados de error de carga.
 *
 * - No se deshabilita con `disabled` (eso le quitaría el foco): usa
 *   `aria-disabled` e ignora los clics mientras carga.
 * - Anuncia `loadingMessage` en una región `role="status"` mientras carga.
 * - Si al terminar la carga el botón se desmonta (el error se sustituye por el
 *   contenido) y el foco ha quedado en `body`, lo mueve a `focusTarget`.
 */
function RetryButton({
  onRetry,
  isRetrying,
  focusTarget,
  children = "Reintentar",
  loadingMessage = "Cargando…",
  className,
  ...props
}: RetryButtonProps) {
  const inFlightRef = useRef(false);
  const retryRequestedRef = useRef(false);
  const focusTargetRef = useRef(focusTarget);

  useEffect(() => {
    focusTargetRef.current = focusTarget;
  }, [focusTarget]);

  useEffect(
    () => () => {
      // Se ejecuta tras el commit que desmonta el botón: el contenido nuevo ya
      // está en el DOM. Solo actuamos si el usuario pidió reintentar y el foco
      // se perdió (no robamos el foco si se movió a otro sitio).
      if (!retryRequestedRef.current || !isFocusLost()) return;

      const element = resolveFocusTarget(focusTargetRef.current);
      if (element) focusElement(element);
    },
    [],
  );

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (isRetrying || inFlightRef.current) {
      event.preventDefault();
      return;
    }

    retryRequestedRef.current = true;
    const result = onRetry();

    if (result instanceof Promise) {
      inFlightRef.current = true;
      void result
        .catch(() => undefined)
        .finally(() => {
          inFlightRef.current = false;
        });
    }
  }

  return (
    <>
      <Button
        type="button"
        {...props}
        aria-disabled={isRetrying}
        onClick={handleClick}
        className={cn("aria-disabled:cursor-progress", className)}
      >
        {isRetrying ? (
          <Spinner className="text-current" role={undefined} aria-hidden="true" />
        ) : (
          <RotateCcw aria-hidden="true" />
        )}
        {children}
      </Button>
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {isRetrying ? loadingMessage : ""}
      </span>
    </>
  );
}

export { RetryButton, type RetryButtonProps, type RetryFocusTarget };
