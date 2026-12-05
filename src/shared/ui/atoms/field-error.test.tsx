import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FieldError } from "@/shared/ui/atoms/field-error";

describe("FieldError", () => {
  it("no renderiza nada sin mensaje", () => {
    const { container } = render(<FieldError id="price-error" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renderiza el mensaje con el id estable y role=alert", () => {
    render(<FieldError id="price-error" message="El precio es obligatorio" />);

    const error = screen.getByRole("alert");
    expect(error).toHaveTextContent("El precio es obligatorio");
    expect(error).toHaveAttribute("id", "price-error");
    expect(error).toHaveClass("text-xs", "font-medium", "text-destructive");
  });

  it('announce={false} quita el role (cuando otro elemento ya lo anuncia)', () => {
    render(
      <FieldError
        id="price-error"
        message="El precio es obligatorio"
        announce={false}
      />,
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("El precio es obligatorio")).toHaveAttribute(
      "id",
      "price-error",
    );
  });
});
