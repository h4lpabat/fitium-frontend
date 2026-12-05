import { ActiveStatusBadge } from "@/shared/ui/molecules/active-status-badge";

function CategoryStatusBadge({ status }: { status: boolean }) {
  return (
    <ActiveStatusBadge
      active={status}
      activeLabel="Activa"
      inactiveLabel="Inactiva"
    />
  );
}

export { CategoryStatusBadge };
