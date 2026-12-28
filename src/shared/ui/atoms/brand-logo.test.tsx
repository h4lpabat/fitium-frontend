import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandLogo } from "./brand-logo";

describe("BrandLogo", () => {
  it("is announced once, as an image named after the product", () => {
    render(<BrandLogo />);

    expect(screen.getAllByRole("img", { name: "Fierki" })).toHaveLength(1);
    expect(screen.queryByText("Fierki")).not.toBeInTheDocument();
  });

  it("draws the name in the text colour, so it reads on light and dark", () => {
    const { container } = render(<BrandLogo />);

    expect(
      container.querySelector('[data-slot="brand-wordmark"]'),
    ).toHaveAttribute("fill", "currentColor");
  });

  it("accepts extra classes", () => {
    render(<BrandLogo className="h-10" />);

    expect(screen.getByRole("img", { name: "Fierki" })).toHaveClass("h-10");
  });
});
