// Barra invertida o caracteres de control: el navegador los normaliza (p. ej.
// "/\evil.com" se lee como "//evil.com") y dejarían salir del sitio.
// eslint-disable-next-line no-control-regex
const UNSAFE_PATH_CHARS = /[\\\u0000-\u001f\u007f]/;

/**
 * Solo acepta rutas internas ("/algo"). Cualquier otra cosa (otro dominio,
 * un esquema como "javascript:", "//", "\") vuelve al inicio (M-5).
 */
export function getSafeRedirectPath(next: string | null): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    UNSAFE_PATH_CHARS.test(next)
  ) {
    return "/";
  }

  try {
    const origin = window.location.origin;
    return new URL(next, origin).origin === origin ? next : "/";
  } catch {
    return "/";
  }
}
