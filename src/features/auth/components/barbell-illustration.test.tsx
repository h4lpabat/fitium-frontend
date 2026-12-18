import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BarbellIllustration } from "./barbell-illustration";
import { LoginWelcomePanel } from "./login-welcome-panel";

describe("BarbellIllustration", () => {
  it("is decorative: hidden from assistive technology", () => {
    const { container } = render(<BarbellIllustration />);

    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("is part of the welcome panel", () => {
    const { container } = render(<LoginWelcomePanel />);

    expect(
      container.querySelector("[data-slot=barbell-illustration]"),
    ).toBeInTheDocument();
  });
});
