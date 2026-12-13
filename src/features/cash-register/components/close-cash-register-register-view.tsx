import { ErrorState } from "@/shared/ui/molecules/state-view";
import type { CashRegisterCloseDetail } from "@/features/cash-register/types/cash-register.type";

import { CloseCashRegisterClosedState } from "./close-cash-register-closed-state";
import {
  CloseCashRegisterFormCard,
  type CloseCashRegisterFormCardProps,
} from "./close-cash-register-form-card";
import { CloseCashRegisterBackLink } from "./close-cash-register-links";

type CloseCashRegisterRegisterViewProps = {
  register: CashRegisterCloseDetail | null | undefined;
  initialAmount: number | null;
  formCardProps: Omit<CloseCashRegisterFormCardProps, "initialAmount">;
};

/** Loaded register: missing, already closed, incomplete data or the count form. */
function CloseCashRegisterRegisterView({
  register,
  initialAmount,
  formCardProps,
}: CloseCashRegisterRegisterViewProps) {
  if (!register) {
    return (
      <ErrorState
        title="No encontramos esa caja"
        description="El turno que intentas cerrar no existe o ya no está disponible."
        actions={<CloseCashRegisterBackLink />}
      />
    );
  }

  if (register.status === "CLOSED" || Boolean(register.closedAt)) {
    return <CloseCashRegisterClosedState closedAt={register.closedAt} />;
  }

  if (initialAmount === null) {
    return (
      <ErrorState
        title="Los datos de la caja están incompletos"
        description="No pudimos leer un monto inicial válido para este turno. Vuelve a la caja e inténtalo de nuevo."
        actions={<CloseCashRegisterBackLink />}
      />
    );
  }

  return (
    <CloseCashRegisterFormCard initialAmount={initialAmount} {...formCardProps} />
  );
}

export { CloseCashRegisterRegisterView };
