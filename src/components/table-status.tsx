import { useState } from "react";

import { cn } from "@/lib/utils";

type TableStatusProps = {
  /** Número de filas que quedan tras aplicar búsqueda y filtros. */
  count: number;
  /** Texto buscado. Si hay búsqueda y 0 filas se anuncia «Sin resultados para «…»». */
  query?: string;
  /** Mensaje para 0 filas sin búsqueda (p. ej. «Sin movimientos con estos filtros»). */
  emptyMessage?: string;
  /**
   * Mientras los datos se están recargando tras cambiar `announceKey`, la región
   * se vacía para no anunciar un recuento obsoleto; al terminar se anuncia el
   * nuevo valor. Una recarga en segundo plano con la misma `announceKey`
   * conserva el último mensaje, así no se repite el anuncio si nada cambió.
   */
  busy?: boolean;
  /**
   * Identifica la consulta mostrada (p. ej. la firma de los filtros). Al
   * cambiar, el siguiente resultado se anuncia aunque el número coincida.
   */
  announceKey?: string;
  /** Formato del recuento (por defecto «1 resultado» / «N resultados»). */
  formatCount?: (count: number) => string;
  /** Por defecto es solo para lectores de pantalla (`sr-only`). */
  className?: string;
};

function defaultFormatCount(count: number) {
  return count === 1 ? "1 resultado" : `${count} resultados`;
}

function getTableStatusMessage({
  count,
  query,
  emptyMessage = "Sin resultados",
  formatCount = defaultFormatCount,
}: Pick<TableStatusProps, "count" | "query" | "emptyMessage" | "formatCount">) {
  if (count > 0) return formatCount(count);

  const search = query?.trim();
  return search ? `Sin resultados para «${search}»` : emptyMessage;
}

/**
 * Región `role="status"` siempre montada que anuncia el resultado de buscar o
 * filtrar una tabla. Debe renderizarse FUERA del condicional que alterna entre
 * la tabla y el estado vacío, para que el lector de pantalla oiga el cambio.
 */
function TableStatus({
  count,
  query,
  emptyMessage,
  busy = false,
  announceKey,
  formatCount,
  className = "sr-only",
}: TableStatusProps) {
  const current = getTableStatusMessage({
    count,
    query,
    emptyMessage,
    formatCount,
  });
  const [announced, setAnnounced] = useState(() => ({
    key: announceKey,
    message: busy ? "" : current,
  }));

  // Patrón «ajustar estado durante el render»: recordamos el último mensaje
  // anunciado y para qué clave, sin efectos ni renders intermedios vacíos.
  if (!busy && (announced.key !== announceKey || announced.message !== current)) {
    setAnnounced({ key: announceKey, message: current });
  }

  const message = !busy
    ? current
    : announced.key === announceKey
      ? announced.message
      : "";

  return (
    <p
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-slot="table-status"
      className={cn(className)}
    >
      {message}
    </p>
  );
}

export { TableStatus, type TableStatusProps };
