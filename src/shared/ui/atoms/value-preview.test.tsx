import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import { formatCurrency } from "@/shared/utils/format";

describe("ValuePreview", () => {
  it('muestra "Se guardará: $ 45.000" con el importe destacado', () => {
    render(<ValuePreview id="price-preview" value={formatCurrency(45_000)} />);

    const preview = document.getElementById("price-preview");
    expect(preview).toHaveTextContent(/^Se guardará: \$\s45\.000$/);
    expect(screen.getByText(/\$\s45\.000/)).toHaveClass(
      "font-medium",
      "text-foreground",
    );
  });

  it('muestra unidades: "Se guardará: 12 unidades"', () => {
    render(<ValuePreview id="stock-preview" value="12 unidades" />);

    expect(document.getElementById("stock-preview")).toHaveTextContent(
      "Se guardará: 12 unidades",
    );
  });

  it("muestra el texto vacío cuando no hay valor", () => {
    render(
      <ValuePreview
        id="price-preview"
        value={null}
        emptyText="Escribe el monto para ver cómo se interpretará."
      />,
    );

    expect(document.getElementById("price-preview")).toHaveTextContent(
      "Escribe el monto para ver cómo se interpretará.",
    );
    expect(screen.queryByText(/Se guardará/)).not.toBeInTheDocument();
  });

  it("no renderiza nada sin valor ni texto vacío", () => {
    const { container } = render(<ValuePreview value={undefined} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("admite otra etiqueta", () => {
    render(<ValuePreview label="Quedará:" value="8 unidades" />);

    expect(screen.getByText(/Quedará:/)).toHaveTextContent(
      "Quedará: 8 unidades",
    );
  });

  it("no es una región aria-live (se anuncia aparte, al salir del campo)", () => {
    render(<ValuePreview id="price-preview" value="$ 1" />);

    const preview = document.getElementById("price-preview");
    expect(preview).not.toHaveAttribute("aria-live");
    expect(preview).not.toHaveAttribute("role");
  });
});
