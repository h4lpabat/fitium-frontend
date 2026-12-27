import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { QueryStateView } from "@/shared/ui/organisms/query-state-view";
import { ErrorState } from "@/shared/ui/molecules/state-view";
import { CloseCashRegisterConfirmDialog } from "@/features/cash-register/components/close-cash-register-confirm-dialog";
import {
  CloseCashRegisterBackLink,
  CloseCashRegisterSecondaryLink,
} from "@/features/cash-register/components/close-cash-register-links";
import { CloseCashRegisterRegisterView } from "@/features/cash-register/components/close-cash-register-register-view";
import { CloseCashRegisterSuccessState } from "@/features/cash-register/components/close-cash-register-success-state";
import { getCloseCashRegisterLoadErrorMessage } from "@/features/cash-register/hooks/use-close-cash-register-detail-query";
import { formatCashRegisterNumber } from "@/features/cash-register/utils/cash-register-number";
import { useCloseCashRegisterPage } from "@/features/cash-register/hooks/use-close-cash-register-page";

function CloseCashRegister() {
  const {
    query,
    control,
    isSubmitting,
    isClosing,
    isClosed,
    closeErrorMessage,
    handleCloseFormSubmit,
    amounts,
    closedAmount,
    closedDifference,
    confirmation,
    submitButtonRef,
    successRef,
    restoreFocusAfterDialog,
  } = useCloseCashRegisterPage();

  // Success wins: the later refetch brings the CLOSED register (or may fail)
  // and must not hide the close confirmation.
  const content = isClosed ? (
    <CloseCashRegisterSuccessState
      closedAmount={closedAmount}
      closedDifference={closedDifference}
      successRef={successRef}
    />
  ) : (
    <QueryStateView
      query={query}
      loadingTitle="Consultando la caja"
      loadingDescription="Estamos cargando los montos del turno para preparar el cierre."
      errorTitle="No pudimos consultar la caja"
      getErrorMessage={getCloseCashRegisterLoadErrorMessage}
      errorSecondaryAction={
        <CloseCashRegisterSecondaryLink to="/cajas">
          <ArrowLeft />
          Volver a caja
        </CloseCashRegisterSecondaryLink>
      }
      focusTarget="close-cash-title"
      idle={
        <ErrorState
          title="No se identificó la caja"
          description="La dirección no incluye un identificador de caja válido. Vuelve a la caja e inicia el cierre desde ahí."
          actions={<CloseCashRegisterBackLink />}
        />
      }
    >
      {(register) => (
        <CloseCashRegisterRegisterView
          register={register}
          initialAmount={amounts.initialAmount}
          formCardProps={{
            control,
            onFormSubmit: handleCloseFormSubmit,
            cashMovement: amounts.cashMovement,
            expectedAmount: amounts.expectedAmount,
            countedAmount: amounts.countedAmount,
            difference: amounts.difference,
            isClosing,
            isSubmitting,
            closeErrorMessage,
            submitButtonRef,
          }}
        />
      )}
    </QueryStateView>
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title={
          query.data
            ? `Cerrar caja ${formatCashRegisterNumber(query.data.registerNumber)}`
            : "Cerrar caja"
        }
        description="Verifica el efectivo físico antes de cerrar el turno."
      />

      {content}

      <CloseCashRegisterConfirmDialog
        isOpen={confirmation.isOpen}
        isClosing={isClosing}
        pendingCountedAmount={confirmation.pendingCountedAmount}
        pendingDifference={confirmation.pendingDifference}
        onOpenChange={confirmation.onOpenChange}
        onConfirm={confirmation.onConfirm}
        onRestoreFocus={restoreFocusAfterDialog}
      />
    </div>
  );
}

export { CloseCashRegister };
