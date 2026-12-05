/** Texto por defecto del recuento de una tabla: «1 resultado» / «N resultados». */
export function formatResultCount(count: number) {
  return count === 1 ? "1 resultado" : `${count} resultados`;
}
