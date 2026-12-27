import type { MembershipPlan } from "@/features/membership-plans/types/membership-plan";
import { formatDisplayName } from "@/shared/utils/display-text";
import { formatShortDate } from "@/shared/utils/format";

import { ALL_PLANS } from "./membership";

/** The applied filters in one line: "27 dic 2026 · Mensual". */
function getCurrentMembershipFilterSummary(
  { date, planId }: { date: Date; planId: string },
  plans: readonly Pick<MembershipPlan, "id" | "name">[],
): string {
  const dateLabel = formatShortDate(date);
  if (planId === ALL_PLANS) return dateLabel;

  const plan = plans.find(({ id }) => id === planId);

  return `${dateLabel} · ${plan ? formatDisplayName(plan.name) : "Plan seleccionado"}`;
}

export { getCurrentMembershipFilterSummary };
