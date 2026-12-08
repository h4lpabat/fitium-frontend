import {
  formatMembershipCalendarDay,
  getLastAccessCalendarDay,
} from "../utils/membership";

type MembershipDateProps = {
  value: string;
  /** `true` para `endDate`, que el backend devuelve como día exclusivo. */
  isExclusiveEnd?: boolean;
};

/** Fecha de membresía en formato largo, sin desplazarla de día por la zona. */
function MembershipDate({
  value,
  isExclusiveEnd = false,
}: MembershipDateProps) {
  const label = formatMembershipCalendarDay(value, isExclusiveEnd);
  const shownDay = isExclusiveEnd ? getLastAccessCalendarDay(value) : value;

  if (!label || !shownDay) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <time dateTime={shownDay} className="whitespace-nowrap">
      {label}
    </time>
  );
}

export { MembershipDate };
