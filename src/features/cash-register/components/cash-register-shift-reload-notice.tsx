import { RefreshCw, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/atoms/button";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/organisms/alert";

type CashRegisterShiftReloadNoticeProps = {
  title: string;
  children: ReactNode;
  onReload: () => void;
  isReloading: boolean;
};

/** Warning about the shift's movements with a way to read them again. */
function CashRegisterShiftReloadNotice({
  title,
  children,
  onReload,
  isReloading,
}: CashRegisterShiftReloadNoticeProps) {
  return (
    <Alert variant="warning" role="alert">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{children}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReload}
          disabled={isReloading}
        >
          <RefreshCw
            aria-hidden="true"
            className={isReloading ? "animate-spin" : undefined}
          />
          {isReloading ? "Cargando…" : "Volver a cargar"}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

export { CashRegisterShiftReloadNotice };
