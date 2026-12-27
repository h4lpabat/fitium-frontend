import { act, screen, waitFor, within } from "@testing-library/react";
import { Link, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { mockWideScreenChanges } from "@/shared/test/mock-wide-screen";
import { renderWithProviders } from "@/shared/test/render";

import { KEEP_FOCUS_STATE } from "@/shared/utils/navigation-state";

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

  it("leaves the focus alone when a screen only updates its own address", async () => {
    const { user } = renderWithProviders(
      <Routes>
        <Route element={<AppLayout accountSession={{} as AccountSession} />}>
          <Route
            path="/"
            element={
              <>
                <h1>Cobrar</h1>
                <Link to="/?cliente=1" state={KEEP_FOCUS_STATE}>
                  Elegir
                </Link>
              </>
            }
          />
        </Route>
      </Routes>,
    );

    await user.click(screen.getByRole("link", { name: "Elegir" }));

    expect(screen.getByRole("link", { name: "Elegir" })).toHaveFocus();
  });

  it("moves focus to the title of the page chosen in the mobile menu", async () => {
    const accountSession: AccountSession = {
      userName: "Ana Pérez",
      isLoggingOut: false,
      onLogout: vi.fn(),
    };
    const { user } = renderWithProviders(
      <Routes>
        <Route element={<AppLayout accountSession={accountSession} />}>
          <Route path="/" element={<h1>Dashboard</h1>} />
          <Route path="/ventas" element={<h1>Ventas</h1>} />
        </Route>
      </Routes>,
    );

    await user.click(screen.getByRole("button", { name: "Abrir menú" }));
    const menu = await screen.findByRole("dialog", { name: "Menú" });
    await user.click(within(menu).getByRole("link", { name: "Ventas" }));

    const title = await screen.findByRole("heading", { level: 1, name: "Ventas" });
    // Radix returns the focus in a timer: wait for it before checking.
    await new Promise((resolve) => setTimeout(resolve, 20));
    await waitFor(() => expect(title).toHaveFocus());
  });

  it("moves focus to the content when the menu closes because the window grew", async () => {
    const notifyWidthChange = mockWideScreenChanges();
    const accountSession: AccountSession = {
      userName: "Ana Pérez",
      isLoggingOut: false,
      onLogout: vi.fn(),
    };
    const { user } = renderWithProviders(
      <Routes>
        <Route element={<AppLayout accountSession={accountSession} />}>
          <Route path="/" element={<h1>Dashboard</h1>} />
        </Route>
      </Routes>,
    );

    await user.click(screen.getByRole("button", { name: "Abrir menú" }));
    await screen.findByRole("dialog", { name: "Menú" });
    act(() => notifyWidthChange(true));

    // The hamburger button is hidden at that width and cannot take the focus.
    await waitFor(() => expect(screen.getByRole("main")).toHaveFocus());
    vi.restoreAllMocks();
  });
});
