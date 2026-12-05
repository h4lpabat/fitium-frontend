import { Lock } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Spinner,
} from "@/shared/ui";
import { formatCurrency } from "@/shared/utils/format";

type CloseCashRegisterConfirmDialogProps = {
  isOpen: boolean;
  isClosing: boolean;
  pendingCountedAmount: number | null;
  pendingDifference: number | null;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: () => void;
  /** Runs instead of Radix's default focus return when the dialog closes. */
  onRestoreFocus: () => void;
};

function ConfirmDescription({
  pendingCountedAmount,
  pendingDifference,
}: Pick<
  CloseCashRegisterConfirmDialogProps,
  "pendingCountedAmount" | "pendingDifference"
>) {
  if (pendingCountedAmount === null) {
    return "Vas a cerrar el turno. Esta acción no se puede deshacer. ¿Confirmas el cierre?";
  }

  if (pendingDifference !== null && pendingDifference !== 0) {
    return (
      <>
        Vas a cerrar el turno con un{" "}
        {pendingDifference > 0 ? "sobrante" : "faltante"} de{" "}
        <span className="font-semibold text-foreground">
          {formatCurrency(Math.abs(pendingDifference))}
        </span>
        . Esta acción no se puede deshacer. ¿Confirmas el cierre?
      </>
    );
  }

  if (pendingDifference === 0) {
    return (
      <>
        La caja cuadra exacto. Vas a cerrar el turno con{" "}
        <span className="font-semibold text-foreground">
          {formatCurrency(pendingCountedAmount)}
        </span>{" "}
        contados en efectivo. Esta acción no se puede deshacer. ¿Confirmas el
        cierre?
      </>
    );
  }

  return (
    <>
      No hay un monto esperado para comparar. Vas a cerrar el turno con{" "}
      <span className="font-semibold text-foreground">
        {formatCurrency(pendingCountedAmount)}
      </span>{" "}
      contados en efectivo. Esta acción no se puede deshacer. ¿Confirmas el
      cierre?
    </>
  );
}

/** Irreversible close confirmation; locked while the request is in flight. */
function CloseCashRegisterConfirmDialog({
  isOpen,
  isClosing,
  pendingCountedAmount,
  pendingDifference,
  onOpenChange,
  onConfirm,
  onRestoreFocus,
}: CloseCashRegisterConfirmDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent
        onEscapeKeyDown={(event) => {
          if (isClosing) {
            event.preventDefault();
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onRestoreFocus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Confirmar cierre de caja</AlertDialogTitle>
          <AlertDialogDescription>
            <ConfirmDescription
              pendingCountedAmount={pendingCountedAmount}
              pendingDifference={pendingDifference}
            />
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isClosing}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={isClosing}
            aria-busy={isClosing || undefined}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {isClosing ? <Spinner className="text-current" /> : <Lock />}
            {isClosing ? "Cerrando caja…" : "Confirmar cierre"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export { CloseCashRegisterConfirmDialog };
