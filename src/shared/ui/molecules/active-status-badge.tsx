import { Badge } from "@/shared/ui/atoms/badge";

type ActiveStatusBadgeProps = {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
};

function ActiveStatusBadge({
  active,
  activeLabel = "Activo",
  inactiveLabel = "Inactivo",
}: ActiveStatusBadgeProps) {
  if (active) {
    return <Badge variant="success">{activeLabel}</Badge>;
  }

  return <Badge variant="muted">{inactiveLabel}</Badge>;
}

export { ActiveStatusBadge };
export type { ActiveStatusBadgeProps };
