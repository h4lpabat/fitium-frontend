import { useLayoutEffect } from "react";

import {
  resolveFocusTarget,
  useRestoreFocus,
  type FocusTarget,
} from "@/shared/hooks/use-restore-focus";

export type DialogFocusProps = {
  /**
   * Disparador al que vuelve el foco. Por defecto, el elemento que tenía el
   * foco al abrirse el diálogo. Úsalo cuando el disparador real no es el
   * elemento enfocado (p. ej. un elemento de menú que se desmonta: pasa el
   * botón que abre el menú).
   */
  returnFocusTo?: FocusTarget;
  /** Destino si el disparador ya no existe. Ver `useRestoreFocus`. */
  fallbackFocus?: FocusTarget;
  /** Sustituye por completo la gestión de foco al cerrar. */
  onCloseAutoFocus?: (event: Event) => void;
};

/**
 * Recuerda el disparador cuando `open` pasa a `true` y devuelve el manejador
 * para `onCloseAutoFocus`. El efecto de layout corre antes de que Radix mueva
 * el foco dentro del diálogo.
 */
export function useDialogRestoreFocus(
  open: boolean,
  { returnFocusTo, fallbackFocus, onCloseAutoFocus }: DialogFocusProps,
) {
  const { remember, restore } = useRestoreFocus({ fallback: fallbackFocus });

  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    const explicit = resolveFocusTarget(returnFocusTo);
    remember(explicit ?? undefined);
    // Solo al abrir: el disparador se fija en ese instante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return onCloseAutoFocus ?? restore;
}
