import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  ProductPrice,
  ProductStatusBadge,
  ProductStockBadge,
} from "@/features/products/components/product-values";

const MUTED = ["bg-muted", "text-muted-foreground"];

describe("ProductStockBadge", () => {
  it("indica en texto que el stock es bajo", () => {
    render(<ProductStockBadge product={{ isActive: true, stock: 3 }} />);
    expect(screen.getByText(/3 unidades/i)).toHaveTextContent(/stock bajo/i);
  });

  it("usa singular con una unidad", () => {
    render(<ProductStockBadge product={{ isActive: true, stock: 1 }} />);
    const badge = screen.getByText(/1 unidad/i);
    expect(badge).not.toHaveTextContent(/1 unidades/i);
    expect(badge).toHaveTextContent(/stock bajo/i);
  });

  it("stock normal no dice stock bajo", () => {
    render(<ProductStockBadge product={{ isActive: true, stock: 20 }} />);
    expect(screen.getByText(/20 unidades/i)).not.toHaveTextContent(
      /stock bajo/i,
    );
  });
});

describe("caracterización de *-values", () => {
  it("estado de plan y producto", () => {
    const c = render(<ProductStatusBadge isActive />);
    expect(screen.getByText("Activo")).toHaveClass("text-success");
    c.unmount();
    render(<ProductStatusBadge isActive={false} />);
    expect(screen.getByText("Inactivo")).toHaveClass(...MUTED);
  });

  it("precios", () => {
    for (const C of [ProductPrice]) {
      const a = render(<C price={45900} className="extra" />);
      const el = screen.getByText(/45\.900/);
      expect(el.tagName).toBe("SPAN");
      expect(el).toHaveClass("tabular-nums", "extra");
      a.unmount();
      const b = render(<C price={null} />);
      expect(screen.getByText("—")).toHaveClass("text-muted-foreground");
      b.unmount();
    }
  });

  it("stock de producto", () => {
    const a = render(<ProductStockBadge product={{ isActive: true, stock: 0 }} />);
    expect(screen.getByText("Agotado")).toHaveClass("text-destructive");
    a.unmount();
    const b = render(<ProductStockBadge product={{ isActive: true, stock: 20 }} />);
    expect(screen.getByText(/20 unidades/)).toHaveClass(...MUTED);
    b.unmount();
    const c = render(<ProductStockBadge product={{ isActive: true, stock: 3 }} />);
    expect(screen.getByText(/3 unidades · stock bajo/i)).toHaveClass("bg-warning/15");
    c.unmount();
    render(<ProductStockBadge product={{ isActive: true, stock: Number.NaN }} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
