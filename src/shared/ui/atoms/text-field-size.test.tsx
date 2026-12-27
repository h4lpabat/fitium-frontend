import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Input } from "./input";
import { Textarea } from "./textarea";

// iPhone zooms the page into any field whose text is smaller than 16px and
// leaves it zoomed. jsdom computes no styles, so the class is what can be
// checked here.
describe("text size of the fields on touch screens", () => {
  it("is 16px in inputs, even when a screen asks for smaller text", () => {
    render(<Input aria-label="Nombre" className="text-xs" />);

    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveClass(
      "pointer-coarse:text-base",
    );
  });

  it("is 16px in text areas", () => {
    render(<Textarea aria-label="Motivo" />);

    expect(screen.getByRole("textbox", { name: "Motivo" })).toHaveClass(
      "pointer-coarse:text-base",
    );
  });
});
