import { useEffect, useRef } from "react";

/**
 * Reinicia un formulario cada vez que su diálogo se abre (y al montarse ya
 * abierto), con los valores de ese momento. Pensado para `FormDialog`:
 *
 * ```tsx
 * const form = useForm<Values>({ defaultValues: EMPTY });
 * useResetOnOpen(open, entity ? toValues(entity) : EMPTY, form.reset);
 * ```
 *
 * `values` y `reset` pueden cambiar de identidad en cada render sin provocar
 * resets: solo cuenta la transición cerrado → abierto.
 */
function useResetOnOpen<TValues>(
  open: boolean,
  values: TValues,
  reset: (values: TValues) => void,
): void {
  const latest = useRef({ values, reset });
  useEffect(() => {
    latest.current = { values, reset };
  });

  useEffect(() => {
    if (open) {
      latest.current.reset(latest.current.values);
    }
  }, [open]);
}

export { useResetOnOpen };
