type HasChangesOptions = {
  /** Ignora espacios al inicio y al final de los textos. Por defecto `false`. */
  trim?: boolean;
};

function normalize(value: unknown, trim: boolean) {
  return trim && typeof value === "string" ? value.trim() : value;
}

/**
 * ¿Difieren los valores actuales del formulario de los iniciales?
 *
 * Sirve para detectar «edición sin cambios» cuando `formState.isDirty` no
 * basta (p. ej. el usuario añade un espacio al final del nombre). Compara
 * campo a campo con `Object.is`; con `{ trim: true }` los textos se comparan
 * sin espacios en los extremos.
 */
function hasChanges<T extends Record<string, unknown>>(
  initial: T,
  current: T,
  { trim = false }: HasChangesOptions = {},
): boolean {
  const keys = new Set([...Object.keys(initial), ...Object.keys(current)]);

  for (const key of keys) {
    if (!Object.is(normalize(initial[key], trim), normalize(current[key], trim))) {
      return true;
    }
  }

  return false;
}

export { hasChanges, type HasChangesOptions };
