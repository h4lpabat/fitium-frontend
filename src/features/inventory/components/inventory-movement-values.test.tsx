import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  InventoryMovementQuantity,
  InventoryMovementTypeBadge,
} from "@/features/inventory/components/inventory-movement-values";
import type { InventoryMovementType } from "@/features/inventory/types/inventory.type";

const MUTED = ["bg-muted", "text-muted-foreground"];

describe("caracterización de *-values", () => {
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

describe("InventoryMovementTypeBadge - unknown codes", () => {
  it("shows a Spanish fallback instead of an empty badge or a raw code", () => {
    const unknownType = "TRANSFER" as unknown as InventoryMovementType;

    render(<InventoryMovementTypeBadge type={unknownType} />);

    expect(screen.getByText("Otro movimiento")).toBeInTheDocument();
    expect(screen.queryByText("TRANSFER")).not.toBeInTheDocument();
  });
});

describe("InventoryMovementTypeBadge - inherited object keys", () => {
  it.each(["constructor", "toString", "__proto__"])(
    "treats %s as an unknown code",
    (inheritedKey) => {
      const unknownType = inheritedKey as unknown as InventoryMovementType;

      render(<InventoryMovementTypeBadge type={unknownType} />);

      expect(screen.getByText("Otro movimiento")).toBeInTheDocument();
    },
  );
});
