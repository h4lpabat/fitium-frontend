import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CategoryStatusBadge } from "@/features/categories/components/category-values";

const MUTED = ["bg-muted", "text-muted-foreground"];

describe("caracterización de *-values", () => {
  it("estado de categoría", () => {
    const { unmount } = render(<CategoryStatusBadge status />);
    expect(screen.getByText("Activa")).toHaveClass("bg-success/10", "text-success");
    unmount();
    render(<CategoryStatusBadge status={false} />);
    expect(screen.getByText("Inactiva")).toHaveClass(...MUTED, "border-transparent");
  });
});
