import type { ExpiredRange } from "../types/membership";
import { DEFAULT_EXPIRED_RANGE, EXPIRED_RANGE_OPTIONS } from "../utils/membership";
import { MembershipRangeFilters } from "./membership-range-filters";

type ExpiredMembershipsFiltersProps = {
  range: ExpiredRange;
  appliedRange: ExpiredRange;
  onRangeChange: (range: ExpiredRange) => void;
  onApply: () => void;
};

/** Range selector of "Membresías vencidas". */
function ExpiredMembershipsFilters(props: ExpiredMembershipsFiltersProps) {
  return (
    <MembershipRangeFilters
      idPrefix="expired-memberships"
      description="Consulta qué clientes no han renovado después del vencimiento."
      legend="Mostrar las que vencieron en los últimos"
      options={EXPIRED_RANGE_OPTIONS}
      summaryPrefix="Últimos"
      defaultRange={DEFAULT_EXPIRED_RANGE}
      {...props}
    />
  );
}

export { ExpiredMembershipsFilters };
