import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui";

function CloseCashRegisterBackLink() {
  return (
    <Button asChild>
      <Link to="/cajas">
        <ArrowLeft />
        Volver a caja
      </Link>
    </Button>
  );
}

function CloseCashRegisterSecondaryLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
      <Link to={to}>{children}</Link>
    </Button>
  );
}

export { CloseCashRegisterBackLink, CloseCashRegisterSecondaryLink };
