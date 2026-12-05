import { Compass, Home, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import { StateView } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui/atoms/button";
import { useDocumentTitle } from "@/shared/hooks/use-document-title";

function NotFoundPage() {
  useDocumentTitle("Página no encontrada");

  return (
    <div className="grid min-h-[60vh] place-items-center py-10">
      <StateView
        icon={Compass}
        title="Página no encontrada"
        titleAs="h1"
        description="La dirección que buscas no existe o se movió. Revisa el enlace o vuelve al inicio."
        actions={
          <Button
            asChild
          >
            <Link to="/">
              <Home />
              Volver al inicio
            </Link>
          </Button>
        }
        secondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/cajas">
              <Wallet />
              Ir a caja
            </Link>
          </Button>
        }
      />
    </div>
  );
}

export { NotFoundPage };
