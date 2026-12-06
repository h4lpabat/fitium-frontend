import { Badge } from "@/shared/ui";
import { DateTimeStack } from "@/shared/ui/atoms/date-time-stack";
import { formatDate } from "@/shared/utils/format";
import type {
  CustomerMembershipStatus,
  CustomerSaleStatus,
  CustomerSaleType,
} from "@/features/customers/types/customer-history";
import { parseCustomerHistoryDate } from "@/features/customers/utils/customer-history";

function CustomerMembershipStatusBadge({
  status,
}: {
  status: CustomerMembershipStatus;
}) {
  if (status === "ACTIVE") {
    return <Badge variant="success">Activa</Badge>;
  }

  if (status === "CANCELLED") {
    return <Badge variant="destructive">Cancelada</Badge>;
  }

  return <Badge variant="muted">Vencida</Badge>;
}

function CustomerSaleStatusBadge({ status }: { status: CustomerSaleStatus }) {
  if (status === "PAID") {
    return <Badge variant="success">Pagada</Badge>;
  }

  if (status === "CANCELLED") {
    return <Badge variant="destructive">Cancelada</Badge>;
  }

  return <Badge variant="warning">Pendiente</Badge>;
}

function CustomerSaleTypeBadge({ type }: { type: CustomerSaleType }) {
  return (
    <Badge variant={type === "INSTALLMENTS" ? "info" : "muted"}>
      {type === "INSTALLMENTS" ? "Cuotas" : "Contado"}
    </Badge>
  );
}

/** Fecha del historial; admite texto y hora o solo fecha. */
function CustomerHistoryDate({
  value,
  withTime = false,
}: {
  value: string;
  withTime?: boolean;
}) {
  const date = parseCustomerHistoryDate(value);

  if (!date) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (withTime) {
    return <DateTimeStack date={date} dateTime={value} />;
  }

  return (
    <time dateTime={value} className="font-medium">
      {formatDate(date)}
    </time>
  );
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// Membership dates are calendar days sent at 00:00Z: format them in UTC so
// the browser time zone (UTC-5 in Colombia) does not move them a day back.
const calendarDayFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * Membership calendar day. `isExclusiveEnd` shows the last day of access,
 * because the server's end date is the first day without access.
 */
function CustomerMembershipDate({
  value,
  isExclusiveEnd = false,
}: {
  value: string;
  isExclusiveEnd?: boolean;
}) {
  const date = parseCustomerHistoryDate(value);

  if (!date) {
    return <span className="text-muted-foreground">—</span>;
  }

  const shownDate = isExclusiveEnd
    ? new Date(date.getTime() - MILLISECONDS_PER_DAY)
    : date;

  return (
    <time dateTime={value} className="font-medium">
      {calendarDayFormatter.format(shownDate)}
    </time>
  );
}

export {
  CustomerHistoryDate,
  CustomerMembershipDate,
  CustomerMembershipStatusBadge,
  CustomerSaleStatusBadge,
  CustomerSaleTypeBadge,
};
