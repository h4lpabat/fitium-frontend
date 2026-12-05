import { Home, RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom";

import { ErrorState } from "@/shared/ui/molecules/state-view";
import { Button } from "@/shared/ui/atoms/button";
import { useDocumentTitle } from "@/shared/hooks/use-document-title";

function getRouteErrorDescription(error: unknown) {
  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return "La dirección solicitada no existe o se movió.";
    }

    return "La ruta solicitada no está disponible en este momento.";
  }

  return "No pudimos cargar esta vista. Revisa la conexión e inténtalo de nuevo.";
}

function RouteErrorPage() {
  const error = useRouteError();

  useDocumentTitle("Error");

  useEffect(() => {
    // El detalle técnico queda solo en la consola para no mostrarlo al usuario.
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-svh place-items-center bg-background p-6 text-foreground">
      <ErrorState
        icon={TriangleAlert}
        title="Algo salió mal"
        titleAs="h1"
        description={getRouteErrorDescription(error)}
        actions={
          <Button onClick={() => window.location.reload()}>
            <RefreshCw />
            Reintentar
          </Button>
        }
        secondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/">
              <Home />
              Volver al inicio
            </Link>
          </Button>
        }
      />
    </div>
  );
}

export { RouteErrorPage };
