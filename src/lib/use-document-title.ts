import { useEffect } from "react";

const APP_NAME = "Fitium";

/**
 * Mantiene el título de la ventana sincronizado con la vista actual.
 * Los lectores de pantalla y la ventana de Tauri reciben un título único
 * por pantalla en lugar de mostrar siempre "Fitium".
 */
function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}

export { useDocumentTitle };
