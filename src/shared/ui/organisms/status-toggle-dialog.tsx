import type { QueryKey } from "@tanstack/react-query";
import { Ban, CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  getApiErrorMessage,
  isSessionExpiredError,
  isUncertainWriteError,
  UNCERTAIN_WRITE_MESSAGE,
} from "@/shared/api/http";
import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/shared/ui/organisms/alert-dialog";
import { useSafeStatusToggle } from "@/shared/hooks/use-safe-status-toggle";

import {
  useDialogRestoreFocus,
  type DialogFocusProps,
} from "@/shared/hooks/use-dialog-restore-focus";

/** Datos mínimos del elemento; la página mapea su campo (`status`/`isActive`). */
export type StatusToggleItem = {
  id: string;
  name: string;
  active: boolean;
};

export type StatusToggleEntity = {
  /** Sustantivo en minúscula y singular: "categoría", "plan", "producto". */
  noun: string;
  gender: "feminine" | "masculine";
};

type ByAction = { deactivate: string; activate: string };

export type StatusToggleDialogProps = DialogFocusProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Elemento a cambiar. Si la página lo deja en `null` al cerrar, el diálogo
   * conserva el último para que el texto no quede vacío durante la salida.
   */
  item: StatusToggleItem | null;
  entity: StatusToggleEntity;
  /** Descripción bajo el título del diálogo. */
  descriptions: ByAction;
  /** Descripción del toast de éxito. */
  successDescriptions: ByAction;
  /** Lista que se refresca tras cualquier desenlace. */
  queryKey: QueryKey;
  /** Estado real en el servidor; `null` si ya no existe. */
  getCurrentStatus: (id: string) => Promise<boolean | null>;
  /** Endpoint que invierte el estado. */
  toggleStatus: (id: string) => Promise<unknown>;
  /** Traduce el error (p. ej. `getCategoryErrorMessage`). */
  getErrorMessage?: (error: unknown, fallback: string) => string;
  errorFallback?: string;
};

const DEFAULT_ERROR_FALLBACK =
  "No se pudo cambiar el estado. Inténtalo de nuevo.";
const NO_CHANGE_DESCRIPTION =
  "No se hizo ningún cambio y la lista se actualizó.";

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getStatusToggleCopy(
  { noun, gender }: StatusToggleEntity,
  isDeactivating: boolean,
) {
  const f = gender === "feminine";
  const article = f ? "la" : "el";
  const demonstrative = f ? "Esta" : "Este";
  const verb = isDeactivating ? "desactivar" : "activar";
  const participle = isDeactivating
    ? f
      ? "desactivada"
      : "desactivado"
    : f
      ? "activada"
      : "activado";
  const targetState = isDeactivating
    ? f
      ? "desactivada"
      : "desactivado"
    : f
      ? "activa"
      : "activo";

  return {
    title: `${capitalize(verb)} ${noun}`,
    actionLabel: capitalize(verb),
    questionStart: `¿Seguro que deseas ${verb} ${article} ${noun}`,
    toggled: `${capitalize(noun)} ${participle}`,
    alreadyInTarget: `${demonstrative} ${noun} ya estaba ${targetState}`,
    notFound: `${demonstrative} ${noun} ya no existe`,
  };
}

/**
 * Confirmación de activar/desactivar. Antes de enviar vuelve a leer el estado
 * real (`useSafeStatusToggle`), así "Desactivar" nunca termina activando.
 *
 * Política de mensajes: éxito y "sin cambios" con toast (el diálogo se
 * cierra); el error se muestra solo dentro del diálogo, que sigue abierto.
 */
function StatusToggleDialog({
  open,
  onOpenChange,
  item,
  entity,
  descriptions,
  successDescriptions,
  queryKey,
  getCurrentStatus,
  toggleStatus,
  getErrorMessage,
  errorFallback = DEFAULT_ERROR_FALLBACK,
  returnFocusTo,
  fallbackFocus,
  onCloseAutoFocus,
}: StatusToggleDialogProps) {
  const [shown, setShown] = useState(item);
  if (item && item !== shown) {
    setShown(item);
  }

  const handleCloseAutoFocus = useDialogRestoreFocus(open, {
    returnFocusTo,
    fallbackFocus,
    onCloseAutoFocus,
  });

  const isDeactivating = shown?.active === true;
  const copy = getStatusToggleCopy(entity, isDeactivating);

  // Copy y acción fijados al confirmar: si la lista se refresca a mitad, el
  // toast sigue describiendo lo que el usuario pidió.
  const requestRef = useRef<{ deactivating: boolean } | null>(null);

  function finish() {
    requestRef.current = null;
    onOpenChange(false);
  }

  const mutation = useSafeStatusToggle({
    queryKey,
    getCurrentStatus,
    toggleStatus,
    onToggled: () => {
      const deactivating = requestRef.current?.deactivating ?? isDeactivating;
      toast.success(getStatusToggleCopy(entity, deactivating).toggled, {
        description: deactivating
          ? successDescriptions.deactivate
          : successDescriptions.activate,
      });
      finish();
    },
    onAlreadyInTarget: () => {
      const deactivating = requestRef.current?.deactivating ?? isDeactivating;
      toast.info(getStatusToggleCopy(entity, deactivating).alreadyInTarget, {
        description: NO_CHANGE_DESCRIPTION,
      });
      finish();
    },
    onNotFound: () => {
      toast.warning(copy.notFound, { description: NO_CHANGE_DESCRIPTION });
      finish();
    },
    onError: () => {
      requestRef.current = null;
    },
  });

  const pending = mutation.isPending;
  const { reset } = mutation;

  const wasOpenRef = useRef(open);
  useEffect(() => {
    if (wasOpenRef.current && !open) {
      reset();
    }
    wasOpenRef.current = open;
  }, [open, reset]);

  function confirm() {
    if (!shown || pending || requestRef.current) {
      return;
    }
    requestRef.current = { deactivating: shown.active };
    mutation.mutate({ id: shown.id, seenStatus: shown.active });
  }

  // Sesión expirada: la app ya lleva al login, no se muestra error aquí.
  const errorMessage = !mutation.isError || isSessionExpiredError(mutation.error)
    ? undefined
    : isUncertainWriteError(mutation.error)
      ? UNCERTAIN_WRITE_MESSAGE
      : (getErrorMessage ?? getApiErrorMessage)(mutation.error, errorFallback);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && pending) {
          return;
        }
        onOpenChange(nextOpen);
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={handleCloseAutoFocus}
        onEscapeKeyDown={(event) => {
          if (pending) {
            event.preventDefault();
          }
        }}
        aria-busy={pending ? true : undefined}
      >
        <AlertDialogHeader>
          <AlertDialogMedia
            className={isDeactivating ? undefined : "bg-success/10 text-success"}
          >
            {isDeactivating ? (
              <Ban aria-hidden="true" />
            ) : (
              <CheckCircle2 aria-hidden="true" />
            )}
          </AlertDialogMedia>
          <AlertDialogTitle>{copy.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {isDeactivating ? descriptions.deactivate : descriptions.activate}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <p className="text-sm text-balance">
          {copy.questionStart}{" "}
          <span className="font-semibold">{shown?.name}</span>?
        </p>

        <FormErrorAlert
          title="No pudimos cambiar el estado"
          message={errorMessage}
        />

        <AlertDialogFooter>
          <AlertDialogCancel
            aria-disabled={pending ? true : undefined}
            className={pending ? "opacity-50" : undefined}
            onClick={(event) => {
              if (pending) {
                event.preventDefault();
              }
            }}
          >
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            variant={isDeactivating ? "destructive" : "default"}
            disabled={!shown}
            aria-disabled={pending ? true : undefined}
            aria-busy={pending ? true : undefined}
            className={pending ? "opacity-50" : undefined}
            onClick={(event) => {
              event.preventDefault();
              confirm();
            }}
          >
            {pending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : isDeactivating ? (
              <Ban aria-hidden="true" />
            ) : (
              <CheckCircle2 aria-hidden="true" />
            )}
            {pending ? "Guardando…" : copy.actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { StatusToggleDialog };
