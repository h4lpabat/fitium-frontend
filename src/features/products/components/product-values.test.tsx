import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProductStockBadge } from "@/features/products/components/product-values";

describe("ProductStockBadge", () => {
  it("indica en texto que el stock es bajo", () => {
    render(<ProductStockBadge stock={3} />);
    expect(screen.getByText(/3 unidades/i)).toHaveTextContent(/stock bajo/i);
  });

  it("usa singular con una unidad", () => {
    render(<ProductStockBadge stock={1} />);
    const badge = screen.getByText(/1 unidad/i);
    expect(badge).not.toHaveTextContent(/1 unidades/i);
    expect(badge).toHaveTextContent(/stock bajo/i);
  });

  it("stock normal no dice stock bajo", () => {
    render(<ProductStockBadge stock={20} />);
    expect(screen.getByText(/20 unidades/i)).not.toHaveTextContent(
      /stock bajo/i,
    );
  });
});
