import {
  useMutation,
  useQueryClient,
  type QueryKey,
  type UseMutationOptions,
  type UseMutationResult,
} from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getApiErrorMessage,
  isSessionExpiredError,
  isUncertainWriteError,
  UNCERTAIN_WRITE_MESSAGE,
} from "@/shared/api/http";

type ToastContent = string | { title: string; description?: string };

/** Dónde se comunica el error: un toast o un Alert dentro del formulario. Nunca ambos. */
type MutationErrorDisplay = "toast" | "inline";

const UNCERTAIN_WRITE_TITLE = "No pudimos confirmar si se guardó";

type UseToastMutationOptions<TData, TVariables> = Omit<
  UseMutationOptions<TData, Error, TVariables>,
  "onSuccess" | "onError"
> & {
  mutationFn: (variables: TVariables) => Promise<TData>;
  /** Claves a invalidar tras el éxito (y tras una escritura incierta). */
  invalidateKeys?: readonly QueryKey[];
  /** Toast de éxito: título fijo, objeto o función de los datos devueltos. */
  successToast?:
    | ToastContent
    | ((data: TData, variables: TVariables) => ToastContent);
  /** Texto si el error no trae un mensaje legible. */
  errorFallback?: string;
  /** Traductor de errores propio del módulo; por defecto `getApiErrorMessage`. */
  getErrorMessage?: (error: unknown, fallback?: string) => string;
  onSuccess?: (data: TData, variables: TVariables) => void;
  /** Se llama con cualquier error, también sesión expirada (p. ej. para mover el foco). */
  onError?: (error: Error, variables: TVariables) => void;
} & (
    | {
        /** Por defecto `"toast"`. Con `"inline"` lee `errorMessage` y pínchalo en un Alert. */
        errorDisplay?: "toast";
        /** Título del toast de error (obligatorio con `"toast"`). */
        errorTitle: string;
      }
    | {
        errorDisplay: "inline";
        /** Innecesario con `"inline"`: el error va en `errorMessage`. */
        errorTitle?: string;
      }
    | {
        /** Valor no literal (`MutationErrorDisplay`): exige `errorTitle`. */
        errorDisplay: MutationErrorDisplay;
        errorTitle: string;
      }
  );

type UseToastMutationResult<TData, TVariables> = UseMutationResult<
  TData,
  Error,
  TVariables
> & {
  /**
   * Mensaje para el Alert del formulario. Solo con `errorDisplay: "inline"`;
   * `null` si no hay error, si la sesión expiró o tras `reset()`.
   */
  errorMessage: string | null;
};

function toToastArgs(content: ToastContent) {
  return typeof content === "string"
    ? { title: content, description: undefined }
    : content;
}

/**
 * `useMutation` con el ciclo habitual de las pantallas: toast de éxito,
 * invalidación de consultas y una sola vía de error.
 *
 * - Sesión expirada: no se muestra ningún error (la app ya lleva al login).
 * - Escritura incierta (timeout tras enviar): se muestra
 *   `UNCERTAIN_WRITE_MESSAGE` (aviso en toast o en línea) y se invalidan las
 *   claves, porque los datos pudieron guardarse.
 */
function useToastMutation<TData, TVariables = void>({
  invalidateKeys = [],
  successToast,
  errorDisplay = "toast",
  errorTitle,
  errorFallback,
  getErrorMessage = getApiErrorMessage,
  onSuccess,
  onError,
  ...mutationOptions
}: UseToastMutationOptions<TData, TVariables>): UseToastMutationResult<
  TData,
  TVariables
> {
  const queryClient = useQueryClient();

  function invalidate() {
    for (const queryKey of invalidateKeys) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }

  function resolveMessage(error: unknown) {
    return isUncertainWriteError(error)
      ? UNCERTAIN_WRITE_MESSAGE
      : getErrorMessage(error, errorFallback);
  }

  const mutation = useMutation<TData, Error, TVariables>({
    ...mutationOptions,
    onSuccess: (data, variables) => {
      if (successToast) {
        const content =
          typeof successToast === "function"
            ? successToast(data, variables)
            : successToast;
        const { title, description } = toToastArgs(content);
        toast.success(title, { description });
      }

      invalidate();
      onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      if (!isSessionExpiredError(error)) {
        const uncertain = isUncertainWriteError(error);

        if (uncertain) invalidate();

        if (errorDisplay === "toast") {
          if (uncertain) {
            toast.warning(UNCERTAIN_WRITE_TITLE, {
              description: UNCERTAIN_WRITE_MESSAGE,
            });
          } else {
            toast.error(errorTitle ?? "", { description: resolveMessage(error) });
          }
        }
      }

      onError?.(error, variables);
    },
  });

  const errorMessage =
    errorDisplay === "inline" &&
    mutation.error &&
    !isSessionExpiredError(mutation.error)
      ? resolveMessage(mutation.error)
      : null;

  return { ...mutation, errorMessage };
}

export {
  useToastMutation,
  type MutationErrorDisplay,
  type ToastContent,
  type UseToastMutationOptions,
  type UseToastMutationResult,
};
