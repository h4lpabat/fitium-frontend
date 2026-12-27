import { ArrowLeftRight, Ellipsis, Plus, Tags } from "lucide-react";
import { Link } from "react-router-dom";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";
import { PageHeader } from "@/shared/ui/atoms/page-header";
import { formatCurrency } from "@/shared/utils/format";

const INVENTORY_LINKS = [
  { to: "/categorias", label: "Categorías", icon: Tags },
  { to: "/productos/movimientos", label: "Movimientos", icon: ArrowLeftRight },
];

/** The links to categories and movements on phones, out of the way of the create action. */
function InventoryLinksMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0 text-muted-foreground sm:hidden"
          aria-label="Más opciones de inventario"
        >
          <Ellipsis aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {INVENTORY_LINKS.map(({ to, label, icon: LinkIcon }) => (
          <DropdownMenuItem key={to} asChild>
            <Link to={to}>
              <LinkIcon aria-hidden="true" />
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type ProductsPageHeaderProps = {
  /** `null` while there is no loaded catalog to value. */
  inventoryValue: number | null;
  onCreateProductClick: () => void;
};

/** Page title with the inventory value; creating a product is its one prominent action. */
function ProductsPageHeader({
  inventoryValue,
  onCreateProductClick,
}: ProductsPageHeaderProps) {
  return (
    <PageHeader
      title="Productos e inventario"
      description={
        inventoryValue === null
          ? undefined
          : `Valor del inventario: ${formatCurrency(inventoryValue)}`
      }
      titleMenu={<InventoryLinksMenu />}
      className="sm:items-center"
      action={
        <>
          {INVENTORY_LINKS.map(({ to, label, icon: LinkIcon }) => (
            <Button
              key={to}
              asChild
              variant="ghost"
              className="text-muted-foreground max-sm:hidden"
            >
              <Link to={to}>
                <LinkIcon aria-hidden="true" />
                {label}
              </Link>
            </Button>
          ))}
          <Button onClick={onCreateProductClick}>
            <Plus aria-hidden="true" />
            Nuevo producto
          </Button>
        </>
      }
    />
  );
}

export { ProductsPageHeader };
