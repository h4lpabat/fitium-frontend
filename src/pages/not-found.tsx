import { Compass, Home, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

import { StateView } from "@/components/state-view";
import { Button } from "@/components/ui";
import { useDocumentTitle } from "@/lib/use-document-title";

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
            className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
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
