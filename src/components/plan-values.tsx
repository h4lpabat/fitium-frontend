import { ActiveStatusBadge } from "@/components/values/active-status-badge";
import { MoneyAmount } from "@/components/values/money-amount";

function PlanPrice({
  price,
  className,
}: {
  price?: number | null;
  className?: string;
}) {
  return <MoneyAmount amount={price} className={className} />;
}

function PlanStatusBadge({ status }: { status: boolean }) {
  return <ActiveStatusBadge active={status} />;
}

export { PlanStatusBadge, PlanPrice };
