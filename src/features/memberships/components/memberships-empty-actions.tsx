import { CalendarRange, Layers, ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";

type CurrentMembershipsEmptyActionProps = {
  isPlanFiltered: boolean;
  onShowAllPlans: () => void;
};

/**
 * With a plan filter the way out is to drop it; otherwise memberships are
 * created by selling a plan.
 */
function CurrentMembershipsEmptyAction({
  isPlanFiltered,
  onShowAllPlans,
}: CurrentMembershipsEmptyActionProps) {
  if (isPlanFiltered) {
    return (
      <Button type="button" variant="outline" onClick={onShowAllPlans}>
        <Layers aria-hidden="true" />
        Ver todos los planes
      </Button>
    );
  }

  return (
    <Button asChild variant="outline">
      <Link to="/ventas/nueva">
        <ReceiptText aria-hidden="true" />
        Registrar una venta
      </Link>
    </Button>
  );
}

type ExpiringMembershipsEmptyActionProps = {
  isLongestRange: boolean;
  onShowLongestRange: () => void;
};

/** Widens the range to 30 days; at 30 days, goes to the current ones. */
function ExpiringMembershipsEmptyAction({
  isLongestRange,
  onShowLongestRange,
}: ExpiringMembershipsEmptyActionProps) {
  if (!isLongestRange) {
    return (
      <Button type="button" variant="outline" onClick={onShowLongestRange}>
        <CalendarRange aria-hidden="true" />
        Ver los próximos 30 días
      </Button>
    );
  }

  return (
    <Button asChild variant="outline">
      <Link to="/membresias/vigentes">
        <CalendarRange aria-hidden="true" />
        Ver membresías vigentes
      </Link>
    </Button>
  );
}

export { CurrentMembershipsEmptyAction, ExpiringMembershipsEmptyAction };
