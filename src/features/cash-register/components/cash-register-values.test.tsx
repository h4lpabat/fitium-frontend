import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  CashRegisterAmount,
  CashRegisterDifference,
  CashRegisterStatusBadge,
} from "@/features/cash-register/components/cash-register-values";

const MUTED = ["bg-muted", "text-muted-foreground"];

describe("caracterización de *-values", () => {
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
});
