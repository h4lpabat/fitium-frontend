import { act, screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { mockWideScreenChanges } from "@/shared/test/mock-wide-screen";
import { renderWithProviders } from "@/shared/test/render";

import { MainNav } from "./main-nav";
import type { AccountSession } from "./navigation-account-section";

function createAccountSession(
  overrides: Partial<AccountSession> = {},
): AccountSession {
  return {
    userName: "Ana Pérez",
    isLoggingOut: false,
    onLogout: vi.fn(),
    ...overrides,
  };
}

function setup(route = "/", accountSession = createAccountSession()) {
  const view = renderWithProviders(
    <Routes>
      <Route path="/login" element={<p>Pantalla de acceso</p>} />
      <Route path="*" element={<MainNav accountSession={accountSession} />} />
    </Routes>,
    { route },
  );

  return { ...view, accountSession };
}

const moreButton = () => screen.getByRole("button", { name: /Más/ });

describe("MainNav", () => {
  it("marca con aria-current la sección activa", () => {
    setup("/ventas");

    expect(screen.getByRole("link", { name: "Ventas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it.each(["/cajas/historial", "/abrir", "/cerrar/5"])(
    "Caja sigue activa en %s",
    (route) => {
      setup(route);

      expect(screen.getByRole("link", { name: "Caja" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    },
  );

  it.each(["/categorias", "/mi-cuenta"])("resalta Más en %s", (route) => {
    setup(route);

    expect(moreButton().className).toContain("bg-secondary");
  });

  it("Más no se resalta en una ruta principal", () => {
    setup("/ventas");

    expect(moreButton().className).not.toContain("bg-secondary");
  });

  it("al elegir una opción del popover se cierra", async () => {
    const { user } = setup("/");

    await user.click(moreButton());
    await user.click(await screen.findByRole("link", { name: "Categorías" }));

    expect(
      screen.queryByRole("link", { name: "Categorías" }),
    ).not.toBeInTheDocument();
  });

  it("closes the popover when the window shrinks and its button disappears", async () => {
    const notifyWidthChange = mockWideScreenChanges();
    const { user } = setup("/");

    await user.click(moreButton());
    await screen.findByRole("dialog", { name: "Más opciones" });
    act(() => notifyWidthChange(false));

    expect(
      screen.queryByRole("dialog", { name: "Más opciones" }),
    ).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("el popover tiene nombre accesible", async () => {
    const { user } = setup("/");

    await user.click(moreButton());

    const dialog = await screen.findByRole("dialog", { name: "Más opciones" });
    expect(
      within(dialog).getByRole("link", { name: "Categorías" }),
    ).toBeInTheDocument();
  });

  it("groups the Categorías link under Catálogos", async () => {
    const { user } = setup("/");

    await user.click(
      screen.getByRole("button", { name: "Más: catálogos y cuenta" }),
    );

    const dialog = await screen.findByRole("dialog", { name: "Más opciones" });
    expect(within(dialog).getByText("Catálogos")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("link", { name: "Categorías" }),
    ).toHaveAttribute("href", "/categorias");
    expect(
      within(dialog).queryByRole("link", { name: /Rutinas|Administración/ }),
    ).not.toBeInTheDocument();
  });

  // The account section is presentational: it receives the session via props.
  it("muestra el nombre del usuario recibido y su sesión activa", async () => {
    const { user } = setup("/");

    await user.click(moreButton());

    const dialog = await screen.findByRole("dialog", { name: "Más opciones" });
    expect(within(dialog).getByText("Ana Pérez")).toBeInTheDocument();
    expect(within(dialog).getByText("Sesión activa")).toBeInTheDocument();
    expect(within(dialog).getByText("AP")).toBeInTheDocument();
  });

  it.each([
    ["JHON PÉREZ", "Jhon Pérez", "JP"],
    ["maría de la cruz", "María de la Cruz", "MC"],
    ["DE LA HOZ", "De la Hoz", "DH"],
    ["Ana McDonald", "Ana McDonald", "AM"],
  ])(
    "shows the signed-in user name %s as %s with uppercase initials that skip name particles",
    async (rawUserName, displayedUserName, displayedInitials) => {
      const { user } = setup(
        "/",
        createAccountSession({ userName: rawUserName }),
      );

      await user.click(moreButton());

      const dialog = await screen.findByRole("dialog", {
        name: "Más opciones",
      });
      expect(within(dialog).getByText(displayedUserName)).toBeInTheDocument();
      expect(within(dialog).getByText(displayedInitials)).toBeInTheDocument();
    },
  );

  it("sin usuario ofrece iniciar sesión en lugar de cerrar sesión", async () => {
    const { user } = setup("/", createAccountSession({ userName: null }));

    await user.click(moreButton());

    const dialog = await screen.findByRole("dialog", { name: "Más opciones" });
    expect(
      within(dialog).getByRole("link", { name: "Iniciar sesión" }),
    ).toHaveAttribute("href", "/login");
    expect(
      within(dialog).queryByRole("button", { name: "Cerrar sesión" }),
    ).not.toBeInTheDocument();
  });

  it("cerrar sesión delega en onLogout sin cerrar el popover por su cuenta", async () => {
    const { user, accountSession } = setup("/");

    await user.click(moreButton());
    await user.click(
      await screen.findByRole("button", { name: "Cerrar sesión" }),
    );

    expect(accountSession.onLogout).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("dialog", { name: "Más opciones" }),
    ).toBeInTheDocument();
  });

  it("el popover se cierra cuando onLogout invoca closeMenu", async () => {
    const onLogout = vi.fn<AccountSession["onLogout"]>();
    const { user } = setup("/", createAccountSession({ onLogout }));

    await user.click(moreButton());
    await user.click(
      await screen.findByRole("button", { name: "Cerrar sesión" }),
    );
    const [closeMenu] = onLogout.mock.calls[0];
    act(() => closeMenu());

    expect(
      screen.queryByRole("dialog", { name: "Más opciones" }),
    ).not.toBeInTheDocument();
  });

  it("deshabilita cerrar sesión mientras está en curso", async () => {
    const { user } = setup("/", createAccountSession({ isLoggingOut: true }));

    await user.click(moreButton());

    expect(
      await screen.findByRole("button", { name: "Cerrar sesión" }),
    ).toBeDisabled();
  });
});
