import { ActiveStatusBadge } from "@/shared/ui/molecules/active-status-badge";
import { MoneyAmount } from "@/shared/ui/atoms/money-amount";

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
