import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";

import { AppLayout } from "./app-layout";

vi.mock("@/shared/ui/organisms/main-nav", () => ({ MainNav: () => null }));
vi.mock("@/shared/ui/molecules/theme-toggle", () => ({ ThemeToggle: () => null }));

type AccountSession = Parameters<typeof AppLayout>[0]["accountSession"];

describe("AppLayout", () => {
  it("moves focus to the page title on load without drawing an outline on it", () => {
    renderWithProviders(
      <Routes>
        <Route element={<AppLayout accountSession={{} as AccountSession} />}>
          <Route path="/" element={<h1>Dashboard</h1>} />
        </Route>
      </Routes>,
    );

    // Screen readers still announce the page.
    expect(screen.getByRole("heading", { level: 1, name: "Dashboard" })).toHaveFocus();
    // jsdom does not compute Tailwind styles: check the rule on the container.
    expect(screen.getByRole("main")).toHaveClass("[&_h1]:outline-none");
  });
});
