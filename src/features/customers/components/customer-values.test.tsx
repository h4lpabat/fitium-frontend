import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CustomerStatusBadge } from "@/features/customers/components/customer-values";

const MUTED = ["bg-muted", "text-muted-foreground"];

describe("CustomerStatusBadge", () => {
  it("muestra el estado activo", () => {
    render(<CustomerStatusBadge status />);
    expect(screen.getByText("Activo")).toHaveClass(
      "bg-success/10",
      "text-success",
    );
  });

  it("muestra el estado inactivo", () => {
    render(<CustomerStatusBadge status={false} />);
    expect(screen.getByText("Inactivo")).toHaveClass(
      ...MUTED,
      "border-transparent",
    );
  });
});
