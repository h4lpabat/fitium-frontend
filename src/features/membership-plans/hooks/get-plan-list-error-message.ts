import { getPlanErrorMessage } from "../api/membership-plan.api";

/** Mensaje de la pantalla de error cuando no carga la lista de planes. */
export function getPlanListErrorMessage(error: unknown): string {
  return getPlanErrorMessage(error, "Revisa tu conexión e inténtalo de nuevo.");
}
