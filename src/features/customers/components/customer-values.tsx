import { ActiveStatusBadge } from "@/shared/ui/molecules/active-status-badge";

function CustomerStatusBadge({ status }: { status: boolean }) {
  return (
    <ActiveStatusBadge
      active={status}
      activeLabel="Activo"
      inactiveLabel="Inactivo"
    />
  );
}

export { CustomerStatusBadge };
