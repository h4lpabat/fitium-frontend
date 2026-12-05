import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
} from "@/features/cash-register/components/cash-register-values";
import { CategoryStatusBadge } from "@/features/categories/components/category-values";
import {
  InventoryMovementQuantity,
  InventoryMovementTypeBadge,
} from "@/features/inventory/components/inventory-movement-values";
import { PlanPrice, PlanStatusBadge } from "@/features/membership-plans/components/plan-values";
import {
  ProductPrice,
  ProductStatusBadge,
  ProductStockBadge,
} from "@/features/products/components/product-values";

const MUTED = ["bg-muted", "text-muted-foreground"];

describe("caracterización de *-values", () => {
  it("estado de categoría", () => {
    const { unmount } = render(<CategoryStatusBadge status />);
    expect(screen.getByText("Activa")).toHaveClass("bg-success/10", "text-success");
    unmount();
    render(<CategoryStatusBadge status={false} />);
    expect(screen.getByText("Inactiva")).toHaveClass(...MUTED, "border-transparent");
  });

  it("estado de plan y producto", () => {
    const a = render(<PlanStatusBadge status />);
    expect(screen.getByText("Activo")).toHaveClass("bg-success/10", "text-success");
    a.unmount();
    const b = render(<PlanStatusBadge status={false} />);
    expect(screen.getByText("Inactivo")).toHaveClass(...MUTED, "border-transparent");
    b.unmount();
    const c = render(<ProductStatusBadge isActive />);
    expect(screen.getByText("Activo")).toHaveClass("text-success");
    c.unmount();
    render(<ProductStatusBadge isActive={false} />);
    expect(screen.getByText("Inactivo")).toHaveClass(...MUTED);
  });

  it("precios", () => {
    for (const C of [PlanPrice, ProductPrice]) {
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
    const a = render(<ProductStockBadge stock={0} />);
    expect(screen.getByText("Agotado")).toHaveClass("text-destructive");
    a.unmount();
    const b = render(<ProductStockBadge stock={20} />);
    expect(screen.getByText(/20 unidades/)).toHaveClass(...MUTED);
    b.unmount();
    const c = render(<ProductStockBadge stock={3} />);
    expect(screen.getByText(/3 unidades · stock bajo/i)).toHaveClass("bg-warning/15");
    c.unmount();
    render(<ProductStockBadge stock={Number.NaN} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("estado de caja", () => {
    const a = render(<CashRegisterStatusBadge status="OPEN" />);
    expect(screen.getByText("Abierta")).toHaveClass("text-success");
    a.unmount();
    const b = render(<CashRegisterStatusBadge status="CLOSED" />);
    expect(screen.getByText("Cerrada")).toHaveClass(...MUTED);
    b.unmount();
    render(<CashRegisterStatusBadge />);
    expect(screen.getByText("Sin estado")).toHaveClass("text-foreground");
  });

  it("importe y diferencia de caja", () => {
    const a = render(<CashRegisterAmount amount={1000} />);
    expect(screen.getByText(/1\.000/)).toHaveClass("tabular-nums");
    a.unmount();
    const b = render(<CashRegisterAmount amount={undefined} />);
    expect(screen.getByText("—")).toHaveClass("text-muted-foreground");
    b.unmount();
    const c = render(<CashRegisterDifference difference={0} />);
    expect(c.container.firstElementChild).toHaveClass("text-success", "font-medium", "tabular-nums");
    c.unmount();
    const d = render(<CashRegisterDifference difference={500} />);
    expect(d.container.firstElementChild).toHaveClass("text-info");
    expect(d.container.firstElementChild?.textContent).toMatch(/^\+.*500/);
    d.unmount();
    const e = render(<CashRegisterDifference difference={-500} />);
    expect(e.container.firstElementChild).toHaveClass("text-destructive");
    expect(e.container.firstElementChild?.textContent).toMatch(/^-.*500/);
    e.unmount();
    render(<CashRegisterDifference difference={null} emptyLabel="Sin cierre" />);
    expect(screen.getByText("Sin cierre")).toHaveClass("text-muted-foreground");
  });

  it("tipo y cantidad de movimiento", () => {
    const a = render(<InventoryMovementTypeBadge type="IN" />);
    expect(a.container.firstElementChild).toHaveClass("text-success");
    a.unmount();
    const b = render(<InventoryMovementTypeBadge type="SALE" />);
    expect(b.container.firstElementChild).toHaveClass("text-info");
    b.unmount();
    const c = render(<InventoryMovementTypeBadge type="ADJUSTMENT" />);
    expect(c.container.firstElementChild).toHaveClass("bg-warning/15");
    c.unmount();
    const d = render(<InventoryMovementTypeBadge type="CANCELLATION" />);
    expect(d.container.firstElementChild).toHaveClass(...MUTED);
    d.unmount();

    const e = render(<InventoryMovementQuantity quantity={2} />);
    expect(e.container.firstElementChild).toHaveClass("text-success", "tabular-nums");
    expect(screen.getByText("2 unidades agregadas")).toHaveClass("sr-only");
    e.unmount();
    const f = render(<InventoryMovementQuantity quantity={-1} />);
    expect(f.container.firstElementChild).toHaveClass("text-destructive");
    expect(screen.getByText("1 unidad descontada")).toHaveClass("sr-only");
    f.unmount();
    render(<InventoryMovementQuantity quantity={0} />);
    expect(screen.getByText("0")).toHaveClass("text-muted-foreground");
  });
});
