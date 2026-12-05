import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PlanPrice, PlanStatusBadge } from "@/features/membership-plans/components/plan-values";

const MUTED = ["bg-muted", "text-muted-foreground"];

describe("caracterización de *-values", () => {
  it("estado de plan y producto", () => {
    const a = render(<PlanStatusBadge status />);
    expect(screen.getByText("Activo")).toHaveClass("bg-success/10", "text-success");
    a.unmount();
    render(<PlanStatusBadge status={false} />);
    expect(screen.getByText("Inactivo")).toHaveClass(...MUTED, "border-transparent");
  });

  it("precios", () => {
    for (const C of [PlanPrice]) {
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
});
