import { SearchX } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { EmptyState } from "@/shared/ui/molecules/state-view";

/** The address points to a sale that does not exist (or no sale at all). */
function SaleNotFoundState() {
  return (
    <EmptyState
      icon={SearchX}
      title="No encontramos esta venta"
      description="Puede que la dirección esté incompleta o que la venta no exista. Búscala en la lista de ventas."
      actions={
        <Button asChild>
          <Link to="/ventas">Ir a ventas</Link>
        </Button>
      }
    />
  );
}

export { SaleNotFoundState };
