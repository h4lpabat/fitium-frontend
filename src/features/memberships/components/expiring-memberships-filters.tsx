import type { ExpiringRange } from "../types/membership";
import { EXPIRING_RANGE_OPTIONS } from "../utils/membership";
import { MembershipRangeFilters } from "./membership-range-filters";

type ExpiringMembershipsFiltersProps = {
  range: ExpiringRange;
  onRangeChange: (range: ExpiringRange) => void;
  onApply: () => void;
};

/** Selector de rango de «Membresías por vencer». */
function ExpiringMembershipsFilters(props: ExpiringMembershipsFiltersProps) {
  return (
    <MembershipRangeFilters
      idPrefix="expiring-memberships"
      description="Consulta las membresías activas que vencen próximamente."
      legend="Mostrar vencimientos en los próximos"
      options={EXPIRING_RANGE_OPTIONS}
      {...props}
    />
  );
}

export { ExpiringMembershipsFilters };
