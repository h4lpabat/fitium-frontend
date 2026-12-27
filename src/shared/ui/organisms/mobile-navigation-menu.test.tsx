import { act, screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

import { mockWideScreenChanges } from "@/shared/test/mock-wide-screen";
import { renderWithProviders } from "@/shared/test/render";

import { MobileNavigationMenu } from "./mobile-navigation-menu";
import type { AccountSession } from "./navigation-account-section";

function setup(route = "/", overrides: Partial<AccountSession> = {}) {
  const accountSession: AccountSession = {
    userName: "Ana Pérez",
    isLoggingOut: false,
    onLogout: vi.fn(),
    ...overrides,
  };
  const view = renderWithProviders(
    <Routes>
      <Route
        path="*"
        element={<MobileNavigationMenu accountSession={accountSession} />}
      />
    </Routes>,
    { route },
  );

  return { ...view, accountSession };
}

const openButton = () => screen.getByRole("button", { name: "Abrir menú" });
const findMenu = () => screen.findByRole("dialog", { name: "Menú" });
const queryMenu = () => screen.queryByRole("dialog", { name: "Menú" });

describe("MobileNavigationMenu", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the options hidden until the button is pressed", () => {
    setup();

    expect(queryMenu()).not.toBeInTheDocument();
    expect(openButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("shows every section, the account and the theme in one list", async () => {
    const { user } = setup();

    await user.click(openButton());

    const menu = within(await findMenu());
    expect(
      menu.getAllByRole("link").map((link) => link.textContent),
    ).toEqual([
      "Dashboard",
      "Caja",
      "Ventas",
      "Membresías",
      "Clientes",
      "Productos e inventario",
      "Planes",
      "Categorías",
      "Mi cuenta",
      "Cambiar contraseña",
    ]);
    expect(menu.getByText("Ana Pérez")).toBeInTheDocument();
    expect(menu.getByRole("button", { name: "Cerrar sesión" })).toBeEnabled();
    expect(
      menu.getByRole("button", { name: /Cambiar a modo/ }),
    ).toBeInTheDocument();
  });

  it("marks only the current section", async () => {
    const { user } = setup("/cajas/historial");

    await user.click(openButton());

    const currentLinks = within(await findMenu())
      .getAllByRole("link")
      .filter((link) => link.getAttribute("aria-current") === "page");
    expect(currentLinks.map((link) => link.textContent)).toEqual(["Caja"]);
    expect(currentLinks[0]).toHaveClass("bg-secondary", "font-semibold");
  });

  it("announces each group as a named list", async () => {
    const { user } = setup();

    await user.click(openButton());

    const sections = within(await findMenu()).getByRole("list", {
      name: "Secciones",
    });
    expect(within(sections).getAllByRole("listitem")).toHaveLength(7);
  });

  it("returns the focus to the button when it is closed after a previous navigation", async () => {
    const { user } = setup();

    await user.click(openButton());
    await user.click(
      within(await findMenu()).getByRole("link", { name: "Ventas" }),
    );
    await user.click(openButton());
    await findMenu();
    await user.keyboard("{Escape}");

    await vi.waitFor(() => expect(openButton()).toHaveFocus());
  });

  it("closes after choosing a section", async () => {
    const { user } = setup();

    await user.click(openButton());
    await user.click(
      within(await findMenu()).getByRole("link", { name: "Ventas" }),
    );

    expect(queryMenu()).not.toBeInTheDocument();
  });

  it("closes with Escape and returns the focus to the button", async () => {
    const { user } = setup();

    await user.click(openButton());
    await findMenu();
    await user.keyboard("{Escape}");

    expect(queryMenu()).not.toBeInTheDocument();
    await vi.waitFor(() => expect(openButton()).toHaveFocus());
  });

  it("closes with its close button", async () => {
    const { user } = setup();

    await user.click(openButton());
    await user.click(
      within(await findMenu()).getByRole("button", { name: "Cerrar menú" }),
    );

    expect(queryMenu()).not.toBeInTheDocument();
  });

  it("delegates the logout and closes only when asked to", async () => {
    const onLogout = vi.fn<AccountSession["onLogout"]>();
    const { user } = setup("/", { onLogout });

    await user.click(openButton());
    await user.click(
      within(await findMenu()).getByRole("button", { name: "Cerrar sesión" }),
    );

    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(queryMenu()).toBeInTheDocument();
    act(() => onLogout.mock.calls[0][0]());
    expect(queryMenu()).not.toBeInTheDocument();
  });

  it("closes when the window grows enough to show the full navigation bar", async () => {
    const notifyWidthChange = mockWideScreenChanges();
    const { user } = setup();

    await user.click(openButton());
    await findMenu();
    act(() => notifyWidthChange(true));

    expect(queryMenu()).not.toBeInTheDocument();
  });
});
