import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHeader } from "@/shared/ui/atoms/page-header";

describe("entorno de pruebas", () => {
  it("renderiza componentes con el alias @/ y matchers de jest-dom", () => {
    render(<PageHeader title="Productos" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Productos" }),
    ).toBeInTheDocument();
  });
});
