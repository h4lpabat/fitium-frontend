import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import axios from "axios";

import { isUncertainWriteError } from "@/shared/api/http";

/**
 * Resultado de un intento de cambio de estado:
 * - "toggled": el estado se cambió en el servidor.
 * - "already-in-target": el elemento ya estaba en el estado deseado (no se
 *   sabe quién lo cambió; puede haber sido el propio usuario); no se envió nada.
 * - "not-found": el elemento ya no existe; no se envió nada.
 */
export type SafeStatusToggleOutcome =
  | "toggled"
  | "already-in-target"
  | "not-found";

export type SafeStatusToggleVariables = {
  id: string;
  /** Estado que el usuario veía al abrir la confirmación. */
  seenStatus: boolean;
};

type UseSafeStatusToggleOptions = {
  /** Lista que se refresca tras cualquier desenlace (también si no se envía nada). */
  queryKey: QueryKey;
  /** Estado actual en el servidor; `null` si el elemento ya no existe. */
  getCurrentStatus: (id: string) => Promise<boolean | null>;
  /** Endpoint que INVIERTE el estado en el servidor (no recibe el deseado). */
  toggleStatus: (id: string) => Promise<unknown>;
  onToggled?: () => void;
  onAlreadyInTarget?: () => void;
  onNotFound?: () => void;
  onError?: (error: unknown) => void;
};

export function isNotFoundError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

/**
 * Los endpoints de "cambiar estado" invierten lo que haya en el servidor. Para
 * que "Desactivar" nunca termine activando por datos desfasados, antes de
 * enviar el cambio se vuelve a leer el estado y solo se envía si coincide con
 * el que el usuario vio.
 *
 * Queda una ventana mínima (entre la lectura y el envío) que solo el backend
 * puede cerrar aceptando el estado deseado.
 */
export function useSafeStatusToggle({
  queryKey,
  getCurrentStatus,
  toggleStatus,
  onToggled,
  onAlreadyInTarget,
  onNotFound,
  onError,
}: UseSafeStatusToggleOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      seenStatus,
    }: SafeStatusToggleVariables): Promise<SafeStatusToggleOutcome> => {
      const currentStatus = await getCurrentStatus(id);

      if (currentStatus === null) {
        return "not-found";
      }

      if (currentStatus !== seenStatus) {
        return "already-in-target";
      }

      await toggleStatus(id);
      return "toggled";
    },
    onSuccess: (outcome) => {
      void queryClient.invalidateQueries({ queryKey });

      if (outcome === "toggled") {
        onToggled?.();
      } else if (outcome === "already-in-target") {
        onAlreadyInTarget?.();
      } else {
        onNotFound?.();
      }
    },
    onError: (error) => {
      // Un timeout tras enviar pudo guardarse: la lista no debe quedar vieja.
      if (isUncertainWriteError(error)) {
        void queryClient.invalidateQueries({ queryKey });
      }
      onError?.(error);
    },
  });
}
