import type { LucideIcon } from "lucide-react";
import { XIcon } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEventHandler,
  type MouseEvent,
  type ReactNode,
} from "react";

import { FormErrorAlert } from "@/shared/ui/organisms/form-error-alert";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/organisms/alert-dialog";
import { Button } from "@/shared/ui/atoms/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/organisms/dialog";

import {
  useDialogRestoreFocus,
  type DialogFocusProps,
} from "@/shared/hooks/use-dialog-restore-focus";

export type FormDialogProps = DialogFocusProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  /** `id` del `<form>`; el botón de envío del pie se liga con `form={formId}`. */
  formId: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Campos del formulario. */
  children: ReactNode;

  /** Envío en curso: bloquea Cancelar, la X, Esc y el clic fuera. */
  pending: boolean;
  /**
   * Hay cambios sin guardar (`formState.isDirty` de RHF). Si es `true`, cerrar
   * pide confirmación antes de descartar.
   */
  isDirty?: boolean;

  submitLabel: ReactNode;
  pendingLabel?: ReactNode;
  submitIcon?: LucideIcon;
  /** "Faltan datos" (p. ej. `!entity`). No usar para el envío en curso. */
  submitDisabled?: boolean;
  cancelLabel?: string;

  /** Título de la alerta de error del servidor. */
  errorTitle: string;
  /**
   * Mensaje del error del servidor. Pasa `mutation.errorMessage` de
   * `useToastMutation({ errorDisplay: "inline" })`: ya viene en `null` si no
   * hay error o la sesión expiró, y evita mostrar el error dos veces.
   */
  errorMessage?: string | null;

  /**
   * Se llama cada vez que el diálogo pasa de abierto a cerrado (por el
   * usuario o porque la página lo cierra tras guardar). Lugar para
   * `form.reset()` y `mutation.reset()`.
   */
  onClosed?: () => void;
};

const DISCARD_TITLE = "¿Descartar los cambios?";
const DISCARD_DESCRIPTION =
  "Tienes cambios sin guardar. Si cierras ahora, se perderán.";

/**
 * Armazón de diálogo de formulario (crear/editar). La página pone el
 * formulario (RHF) y la mutación; este componente se encarga de cabecera,
 * cuerpo desplazable, error del servidor, pie y política de cierre.
 *
 * Reinicio del formulario: el diálogo no toca el estado de RHF. Hay que
 * reiniciarlo en dos momentos: al ABRIR (para cargar la entidad a editar o
 * los valores vacíos) y al CERRAR (`onClosed`, que descarta lo escrito).
 * Para el reinicio al abrir puedes usar `useResetOnOpen`
 * (`@/hooks/use-reset-on-open`):
 *
 * ```tsx
 * const form = useForm<Values>({ defaultValues: EMPTY });
 * const save = useToastMutation({ mutationFn, errorDisplay: "inline" });
 *
 * useResetOnOpen(open, entity ? toValues(entity) : EMPTY, form.reset);
 *
 * <FormDialog
 *   open={open}
 *   onOpenChange={setOpen}
 *   isDirty={form.formState.isDirty}
 *   errorMessage={save.errorMessage}
 *   onClosed={() => {
 *     form.reset(EMPTY);
 *     save.reset();
 *   }}
 *   ...
 * />
 * ```
 *
 * Si necesitas saber si hubo cambios reales ignorando espacios (editar sin
 * modificar nada), usa `hasChanges` de `@/lib/form/has-changes`.
 */
function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  formId,
  onSubmit,
  children,
  pending,
  isDirty = false,
  submitLabel,
  pendingLabel,
  submitIcon,
  submitDisabled,
  cancelLabel = "Cancelar",
  errorTitle,
  errorMessage,
  onClosed,
  returnFocusTo,
  fallbackFocus,
  onCloseAutoFocus,
}: FormDialogProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const discardingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Elemento del formulario con el foco al pedir confirmación.
  const focusBeforeConfirmRef = useRef<HTMLElement | null>(null);
  const handleCloseAutoFocus = useDialogRestoreFocus(open, {
    returnFocusTo,
    fallbackFocus,
    onCloseAutoFocus,
  });

  const onClosedRef = useRef(onClosed);
  useEffect(() => {
    onClosedRef.current = onClosed;
  });

  const wasOpenRef = useRef(open);
  useEffect(() => {
    if (wasOpenRef.current && !open) {
      setConfirmOpen(false);
      onClosedRef.current?.();
    }
    wasOpenRef.current = open;
  }, [open]);

  function requestClose() {
    if (pending) {
      return;
    }
    if (isDirty) {
      const active = document.activeElement;
      focusBeforeConfirmRef.current =
        active instanceof HTMLElement && dialogRef.current?.contains(active)
          ? active
          : null;
      setConfirmOpen(true);
      return;
    }
    onOpenChange(false);
  }

  function blockWhilePending(event: Event) {
    if (pending) {
      event.preventDefault();
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          onOpenChange(true);
        } else {
          requestClose();
        }
      }}
    >
      <DialogContent
        ref={dialogRef}
        showCloseButton={false}
        onCloseAutoFocus={handleCloseAutoFocus}
        onEscapeKeyDown={blockWhilePending}
        onInteractOutside={blockWhilePending}
        aria-busy={pending ? true : undefined}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form id={formId} onSubmit={onSubmit} noValidate>
          <div className="space-y-4 py-2">
            {children}
            <FormErrorAlert
              title={errorTitle}
              message={errorMessage ?? undefined}
            />
          </div>
        </form>

        <DialogFooter>
          <DialogClose asChild onClick={blockClickWhilePending(pending)}>
            <Button
              variant="outline"
              type="button"
              aria-disabled={pending ? true : undefined}
            >
              {cancelLabel}
            </Button>
          </DialogClose>
          <SubmitButton
            form={formId}
            pending={pending}
            label={submitLabel}
            pendingLabel={pendingLabel}
            icon={submitIcon}
            disabled={submitDisabled}
          />
        </DialogFooter>

        <DialogClose asChild onClick={blockClickWhilePending(pending)}>
          <Button
            variant="ghost"
            className="absolute top-4 right-4"
            size="icon-sm"
            type="button"
            aria-label="Cerrar"
            aria-disabled={pending ? true : undefined}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </DialogClose>
      </DialogContent>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent
          size="sm"
          onCloseAutoFocus={(event) => {
            // Al descartar, el diálogo padre devuelve el foco al disparador.
            if (discardingRef.current) {
              event.preventDefault();
              discardingRef.current = false;
              return;
            }
            // «Seguir editando»: el foco vuelve al formulario (el AlertDialog
            // no tiene disparador y, si no, caería en <body>).
            event.preventDefault();
            const previous = focusBeforeConfirmRef.current;
            focusBeforeConfirmRef.current = null;
            if (previous?.isConnected) {
              previous.focus();
            } else {
              dialogRef.current?.focus();
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{DISCARD_TITLE}</AlertDialogTitle>
            <AlertDialogDescription>{DISCARD_DESCRIPTION}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Seguir editando</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                discardingRef.current = true;
                onOpenChange(false);
              }}
            >
              Descartar cambios
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

function blockClickWhilePending(pending: boolean) {
  return (event: MouseEvent) => {
    if (pending) {
      event.preventDefault();
    }
  };
}

export { FormDialog };
