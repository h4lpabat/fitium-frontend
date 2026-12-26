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

type LongestRangeEmptyActionProps = {
  isLongestRange: boolean;
  onShowLongestRange: () => void;
};

function CurrentMembershipsLink() {
  return (
    <Button asChild variant="outline">
      <Link to="/membresias/vigentes">
        <CalendarRange aria-hidden="true" />
        Ver membresías vigentes
      </Link>
    </Button>
  );
}

/** Widens the range to 30 days; at 30 days, goes to the current ones. */
function ExpiringMembershipsEmptyAction({
  isLongestRange,
  onShowLongestRange,
}: LongestRangeEmptyActionProps) {
  if (!isLongestRange) {
    return (
      <Button type="button" variant="outline" onClick={onShowLongestRange}>
        <CalendarRange aria-hidden="true" />
        Ver los próximos 30 días
      </Button>
    );
  }

  return <CurrentMembershipsLink />;
}

/** Widens the range to one year; at one year, goes to the current ones. */
function ExpiredMembershipsEmptyAction({
  isLongestRange,
  isRefreshing,
  onShowLongestRange,
}: LongestRangeEmptyActionProps & { isRefreshing: boolean }) {
  if (!isLongestRange) {
    return (
      <Button
        type="button"
        variant="outline"
        disabled={isRefreshing}
        onClick={onShowLongestRange}
      >
        <CalendarRange aria-hidden="true" />
        Buscar en el último año
      </Button>
    );
  }

  return <CurrentMembershipsLink />;
}

export {
  CurrentMembershipsEmptyAction,
  ExpiredMembershipsEmptyAction,
  ExpiringMembershipsEmptyAction,
};
