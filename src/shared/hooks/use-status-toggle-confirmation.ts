import type { QueryKey } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  getApiErrorMessage,
  isSessionExpiredError,
  isUncertainWriteError,
  UNCERTAIN_WRITE_MESSAGE,
} from "@/shared/api/http";
import { useSafeStatusToggle } from "@/shared/hooks/use-safe-status-toggle";
import {
  getStatusToggleCopy,
  type StatusToggleCopy,
  type StatusToggleEntity,
} from "@/shared/utils/status-toggle-copy";

/** Minimal item data; the page maps its own field (`status`/`isActive`). */
export type StatusToggleItem = {
  id: string;
  name: string;
  active: boolean;
};

export type StatusToggleTextByAction = { deactivate: string; activate: string };

export type UseStatusToggleConfirmationOptions = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Item to change; when it becomes `null`, the last one is kept. */
  item: StatusToggleItem | null;
  entity: StatusToggleEntity;
  /** Description of the success toast. */
  successDescriptions: StatusToggleTextByAction;
  /** List refreshed after any outcome. */
  queryKey: QueryKey;
  /** Real status on the server; `null` if it no longer exists. */
  getCurrentStatus: (id: string) => Promise<boolean | null>;
  /** Endpoint that flips the status. */
  toggleStatus: (id: string) => Promise<unknown>;
  /** Translates the error (e.g. `getCategoryErrorMessage`). */
  getErrorMessage?: (error: unknown, fallback: string) => string;
  errorFallback: string;
};

const NO_CHANGE_DESCRIPTION =
  "No se hizo ningún cambio y la lista se actualizó.";

/**
 * State and actions of the activate/deactivate confirmation. Re-reads the real
 * status before sending (`useSafeStatusToggle`), so "Desactivar" never ends
 * up activating. Success and "no change" go to a toast and close the dialog;
 * the error is returned as `errorMessage` and the dialog stays open.
 */
export function useStatusToggleConfirmation({
  open,
  onOpenChange,
  item,
  entity,
  successDescriptions,
  queryKey,
  getCurrentStatus,
  toggleStatus,
  getErrorMessage,
  errorFallback,
}: UseStatusToggleConfirmationOptions): {
  shownItem: StatusToggleItem | null;
  isDeactivating: boolean;
  copy: StatusToggleCopy;
  pending: boolean;
  errorMessage: string | undefined;
  confirm: () => void;
} {
  const [shownItem, setShownItem] = useState(item);
  if (item && item !== shownItem) {
    setShownItem(item);
  }

  const isDeactivating = shownItem?.active === true;
  const copy = getStatusToggleCopy(entity, isDeactivating);

  // Copy and action pinned at confirmation: if the list refreshes midway, the
  // toast still describes what the user asked for.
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
    if (!shownItem || pending || requestRef.current) {
      return;
    }
    requestRef.current = { deactivating: shownItem.active };
    mutation.mutate({ id: shownItem.id, seenStatus: shownItem.active });
  }

  // Expired session: the app already redirects to login, no error shown here.
  const errorMessage = !mutation.isError || isSessionExpiredError(mutation.error)
    ? undefined
    : isUncertainWriteError(mutation.error)
      ? UNCERTAIN_WRITE_MESSAGE
      : (getErrorMessage ?? getApiErrorMessage)(mutation.error, errorFallback);

  return { shownItem, isDeactivating, copy, pending, errorMessage, confirm };
}
