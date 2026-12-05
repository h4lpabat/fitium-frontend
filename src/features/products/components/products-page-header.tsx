import { ArrowLeftRight, Plus, Tags } from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { Button } from "@/shared/ui";

type ProductsPageHeaderProps = {
  onCreateProductClick: () => void;
};

/** Page title with links to categories and movements and the create action. */
function ProductsPageHeader({ onCreateProductClick }: ProductsPageHeaderProps) {
  return (
    <PageHeader
      title="Productos e inventario"
      description="Gestiona el catálogo de productos y las existencias disponibles."
      action={
        <>
          <Button asChild variant="outline">
            <Link to="/categorias">
              <Tags />
              Categorías
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/productos/movimientos">
              <ArrowLeftRight />
              Movimientos
            </Link>
          </Button>
          <Button onClick={onCreateProductClick}>
            <Plus />
            Nuevo producto
          </Button>
        </>
      }
    />
  );
}

export { ProductsPageHeader };
