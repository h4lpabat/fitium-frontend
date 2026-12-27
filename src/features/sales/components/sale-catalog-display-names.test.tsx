import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { SaleCartController } from "../hooks/use-sale-cart";
import { buildCartLine, buildPlanEntry, buildProductEntry } from "../test/sale-cart-fixtures";
import { SaleCartLine } from "./sale-cart-line";
import { SaleCatalogCard } from "./sale-catalog-card";
import { SaleCategoryFilter } from "./sale-category-filter";

const shoutedProduct = buildProductEntry({ name: "PROTEÍNA WHEY", categoryName: "SUPLEMENTOS" });
const shoutedPlan = buildPlanEntry({ name: "PLAN MENSUAL" });

function buildCartController(): SaleCartController {
  return {
    removeEntry: vi.fn(),
    increaseQuantity: vi.fn(),
    decreaseQuantity: vi.fn(),
  } as unknown as SaleCartController;
}

describe("SaleCatalogCard - display names", () => {
  it("shows the product and category names in sentence case", () => {
    render(<SaleCatalogCard entry={shoutedProduct} unavailableReason={null} onAddEntry={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Proteína whey" })).toBeInTheDocument();
    expect(screen.getByText("Suplementos")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar Proteína whey" })).toBeInTheDocument();
  });

  it("formats the name inside the reason of a disabled button", () => {
    render(<SaleCatalogCard entry={shoutedPlan} unavailableReason="Ya hay un plan en el carrito" onAddEntry={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Plan mensual: Ya hay un plan en el carrito" })).toBeDisabled();
  });

  it("keeps a name written in intentional mixed case", () => {
    render(<SaleCatalogCard entry={buildPlanEntry({ name: "CrossFit" })} unavailableReason={null} onAddEntry={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "CrossFit" })).toBeInTheDocument();
  });
});

describe("SaleCategoryFilter", () => {
  it("shows the category names in sentence case", async () => {
    const user = userEvent.setup();
    render(
      <SaleCategoryFilter
        categories={[
          { id: "all", name: "Todas las categorías" },
          { id: "category-supplements", name: "SUPLEMENTOS" },
        ]}
        activeCategoryId="all"
        onCategoryChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("combobox", { name: "Categoría" })).toHaveTextContent("Todas las categorías");
    await user.click(screen.getByRole("combobox", { name: "Categoría" }));
    expect(screen.getByRole("option", { name: "Suplementos" })).toBeInTheDocument();
  });

  it("finds one of many categories by typing, keeping the way back to all", async () => {
    const handleCategoryChange = vi.fn();
    const user = userEvent.setup();
    render(
      <SaleCategoryFilter
        categories={[
          { id: "all", name: "Todas las categorías" },
          ...Array.from({ length: 30 }, (_, index) => ({ id: `category-${index}`, name: `Categoría ${index}` })),
          { id: "category-drinks", name: "Hidratación" },
        ]}
        activeCategoryId="all"
        onCategoryChange={handleCategoryChange}
      />,
    );

    await user.click(screen.getByRole("combobox", { name: "Categoría" }));
    await user.type(screen.getByRole("combobox", { name: "Buscar categoría" }), "hidratacion");
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Todas las categorías",
      "Hidratación",
    ]);

    await user.click(screen.getByRole("option", { name: "Hidratación" }));
    expect(handleCategoryChange).toHaveBeenCalledWith("category-drinks");
  });
});

describe("SaleCartLine - display names", () => {
  it("shows the line title and its button names in sentence case", () => {
    render(
      <ul>
        <SaleCartLine line={buildCartLine(shoutedProduct, 2)} cart={buildCartController()} />
      </ul>,
    );

    expect(screen.getByText("Proteína whey")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Proteína whey del carrito" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar una unidad de Proteína whey" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar una unidad de Proteína whey" })).toBeInTheDocument();
  });
});
