import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getCashRegisters,
  getOpenCashRegister,
} from "@/features/cash-register/api/cash-register.api";
import { CashRegisterHistory } from "@/features/cash-register/pages/cash-register-history-page";
import { renderWithProviders } from "@/shared/test/render";
import type { CashRegisterHistoryItem } from "@/features/cash-register/types/cash-register.type";

vi.mock("@/features/cash-register/api/cash-register.api", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/features/cash-register/api/cash-register.api")>();

  return {
    ...original,
    getCashRegisters: vi.fn(),
    getOpenCashRegister: vi.fn(),
  };
});

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * 25 turnos, el más nuevo primero (orden del API). El turno i abre el día i de
 * noviembre de 2026 y vale 50.000 + i * 10.000. c25 sigue abierto; c24 llega
 * sin `status` (se resuelve con la caja abierta).
 */
function buildRegisters(): CashRegisterHistoryItem[] {
  const rows: CashRegisterHistoryItem[] = [];

  for (let i = 25; i >= 1; i--) {
    const isOpen = i === 25;
    rows.push({
      id: `c${pad(i)}`,
      registerNumber: i,
      initialAmount: 50000 + i * 10000,
      openedAt: `2026-11-${pad(i)}T12:00:00Z`,
      status: isOpen ? "OPEN" : i === 24 ? undefined : "CLOSED",
      closedAt: isOpen ? null : `2026-11-${pad(i)}T14:00:00Z`,
      expectedAmount: isOpen ? null : 100000,
      countedAmount: isOpen ? null : i === 20 ? 95000 : 100000,
    });
  }

  return rows;
}

function dataRows() {
  return screen.getAllByRole("row").slice(1);
}

function mockData(
  registers = buildRegisters(),
  openId: string | null = "c25",
) {
  vi.mocked(getCashRegisters).mockResolvedValue(registers);
  vi.mocked(getOpenCashRegister).mockResolvedValue(
    openId
      ? { id: openId, registerNumber: 25, initialAmount: 1, openedAt: "2026-11-25T12:00:00Z" }
      : null,
  );
}

async function renderPage() {
  const utils = renderWithProviders(<CashRegisterHistory />);
  await screen.findByRole("table");
  return utils;
}

describe("CashRegisterHistory", () => {
  beforeEach(() => {
    vi.mocked(getCashRegisters).mockReset();
    vi.mocked(getOpenCashRegister).mockReset();
  });

  it.each(["C-0007", "c-7"])("finds a register by typing «%s»", async (text) => {
    mockData();
    const { user } = renderWithProviders(<CashRegisterHistory />);
    await screen.findByRole("columnheader", { name: "Caja" });

    await user.type(screen.getByRole("textbox"), text);

    await waitFor(() => expect(dataRows()).toHaveLength(1));
    expect(within(dataRows()[0]).getByText("C-0007")).toBeInTheDocument();
  });

  it("muestra el estado de carga", () => {
    vi.mocked(getCashRegisters).mockReturnValue(new Promise(() => {}));
    vi.mocked(getOpenCashRegister).mockReturnValue(new Promise(() => {}));

    renderWithProviders(<CashRegisterHistory />);

    expect(screen.getByText("Cargando el historial")).toBeInTheDocument();
  });

  it("con error muestra el aviso y Reintentar vuelve a consultar", async () => {
    vi.mocked(getCashRegisters)
      .mockRejectedValueOnce(new Error("fallo"))
      .mockResolvedValueOnce(buildRegisters());
    vi.mocked(getOpenCashRegister).mockResolvedValue(null);

    const { user } = renderWithProviders(<CashRegisterHistory />);

    expect(
      await screen.findByText("No pudimos cargar el historial"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /volver a caja/i }).length,
    ).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(getCashRegisters).toHaveBeenCalledTimes(2);
  });

  it("sin turnos muestra el estado vacío", async () => {
    mockData([], null);

    renderWithProviders(<CashRegisterHistory />);

    expect(
      await screen.findByText("Todavía no hay cajas registradas"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("muestra los totales y el enlace a la caja abierta", async () => {
    mockData();
    await renderPage();

    expect(screen.getByText("Turnos registrados")).toBeInTheDocument();
    expect(screen.getAllByText("25").length).toBeGreaterThan(0);
    expect(screen.getByText("Turno en curso")).toBeInTheDocument();
    expect(screen.getAllByText("24").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Último cierre: 24 de noviembre de 2026/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /ir a caja/i })).toHaveAttribute(
      "href",
      "/cajas",
    );
  });

  it("sin caja abierta ofrece Abrir caja", async () => {
    mockData(
      buildRegisters().filter((r) => r.id !== "c25"),
      null,
    );
    await renderPage();

    expect(screen.getByRole("link", { name: /abrir caja/i })).toHaveAttribute(
      "href",
      "/abrir",
    );
  });

  it("pagina de 10 en 10 y llega a la última página", async () => {
    mockData();
    const { user } = await renderPage();

    expect(dataRows()).toHaveLength(10);

    await user.click(screen.getByLabelText("Ir a la página 3"));
    expect(dataRows()).toHaveLength(5);

    await user.click(screen.getByLabelText("Ir a la página 2"));
    expect(dataRows()).toHaveLength(10);
  });

  it("filtra por pestañas Abiertas y Cerradas y vuelve a la página 1", async () => {
    mockData();
    const { user } = await renderPage();

    await user.click(screen.getByLabelText("Ir a la página 2"));
    await user.click(screen.getByRole("button", { name: "Abiertas" }));

    expect(dataRows()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Abiertas" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("link", { name: /cerrar caja/i })).toHaveAttribute(
      "href",
      "/cerrar/c25",
    );

    await user.click(screen.getByRole("button", { name: "Cerradas" }));
    expect(dataRows()).toHaveLength(10);
    expect(screen.queryByRole("link", { name: /cerrar caja/i })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Todas" }));
    expect(dataRows()).toHaveLength(10);
  });

  it("la pestaña activa usa el verde suave, no el verde sólido de la acción principal", async () => {
    mockData();
    const { user } = await renderPage();

    await user.click(screen.getByRole("button", { name: "Abiertas" }));

    const activeTab = screen.getByRole("button", { name: "Abiertas" });
    expect(activeTab).toHaveClass("bg-secondary", "text-secondary-foreground");
    expect(activeTab).not.toHaveClass("bg-primary");
  });

  it("sin cajas abiertas, la pestaña Abiertas muestra su vacío", async () => {
    mockData(
      buildRegisters().filter((r) => r.id !== "c25"),
      null,
    );
    const { user } = await renderPage();

    await user.click(screen.getByRole("button", { name: "Abiertas" }));

    expect(screen.getAllByText("No hay cajas abiertas").length).toBeGreaterThan(0);
    expect(
      screen.getByText("No hay turnos abiertos que coincidan con el filtro."),
    ).toBeInTheDocument();
  });

  it("sin cajas cerradas, la pestaña Cerradas muestra su vacío", async () => {
    mockData([buildRegisters()[0]]);
    const { user } = await renderPage();

    await user.click(screen.getByRole("button", { name: "Cerradas" }));

    expect(screen.getAllByText("No hay cajas cerradas").length).toBeGreaterThan(0);
  });

  it("la búsqueda sin coincidencias muestra el vacío por búsqueda", async () => {
    mockData();
    const { user } = await renderPage();

    await user.type(
      screen.getByRole("textbox", { name: "Buscar turnos" }),
      "zzz",
    );

    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    expect(
      screen.getByText("No hay turnos que coincidan con la búsqueda."),
    ).toBeInTheDocument();
  });

  it("busca por estado, monto y fecha", async () => {
    mockData();
    const { user } = await renderPage();
    const box = screen.getByRole("textbox", { name: "Buscar turnos" });

    await user.type(box, "abierta");
    expect(dataRows()).toHaveLength(1);

    await user.clear(box);
    await user.type(box, "100.000");
    expect(dataRows()).toHaveLength(1);

    await user.clear(box);
    await user.type(box, "20/11");
    expect(dataRows()).toHaveLength(1);

    await user.clear(box);
    await user.type(box, "cerrada");
    expect(dataRows()).toHaveLength(10);
  });

  it("la búsqueda vuelve a la página 1", async () => {
    mockData();
    const { user } = await renderPage();

    await user.click(screen.getByLabelText("Ir a la página 3"));
    await user.type(
      screen.getByRole("textbox", { name: "Buscar turnos" }),
      "cerrada",
    );

    expect(dataRows()).toHaveLength(10);
    expect(
      screen.getByLabelText("Ir a la página 1"),
    ).toHaveAttribute("aria-current", "page");
  });

  it("ordena por Apertura: primer clic asc, segundo desc, sin quitar", async () => {
    mockData();
    const { user } = await renderPage();
    const header = screen.getByRole("columnheader", { name: /apertura/i });
    const button = within(header).getByRole("button");

    expect(header).toHaveAttribute("aria-sort", "none");
    expect(
      within(dataRows()[0]).getAllByText(/25 de noviembre/)[0],
    ).toBeInTheDocument();

    await user.click(button);
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(
      within(dataRows()[0]).getAllByText(/01 de noviembre/)[0],
    ).toBeInTheDocument();

    await user.click(button);
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(
      within(dataRows()[0]).getAllByText(/25 de noviembre/)[0],
    ).toBeInTheDocument();

    await user.click(button);
    expect(header).toHaveAttribute("aria-sort", "ascending");
  });

  it("ordena por Monto inicial: primer clic asc, segundo desc", async () => {
    mockData();
    const { user } = await renderPage();
    const header = screen.getByRole("columnheader", { name: /monto inicial/i });
    const button = within(header).getByRole("button");

    await user.click(button);
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(dataRows()[0]).toHaveTextContent(/60\.000/);

    await user.click(button);
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(dataRows()[0]).toHaveTextContent(/300\.000/);
  });

  it("solo Apertura y Monto inicial son ordenables", async () => {
    mockData();
    await renderPage();

    const sortable = screen
      .getAllByRole("columnheader")
      .filter((h) => within(h).queryByRole("button"));
    expect(sortable).toHaveLength(2);
  });

  it("los iconos de orden inactivos no usan opacidad", async () => {
    mockData();
    await renderPage();
    const header = screen.getByRole("columnheader", { name: /apertura/i });

    expect(header.querySelector("svg")?.getAttribute("class")).not.toMatch(
      /\/70/,
    );
  });

  it("turnos abiertos tienen Cerrar caja y cerrados tienen Detalle", async () => {
    mockData();
    await renderPage();

    const rows = dataRows();
    expect(
      within(rows[0]).getByRole("link", { name: /cerrar caja/i }),
    ).toBeInTheDocument();
    expect(
      within(rows[0]).queryByRole("button", { name: /detalle/i }),
    ).toBeNull();
    expect(
      within(rows[1]).getByRole("button", { name: /ver detalle/i }),
    ).toBeInTheDocument();
  });

  it("el detalle muestra los montos, la diferencia y se cierra", async () => {
    mockData();
    const { user } = await renderPage();

    await user.click(
      screen.getByRole("button", {
        name: "Ver detalle del turno abierto el 20 de noviembre de 2026",
      }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Detalle del turno",
    });
    expect(within(dialog).getByText("C-0020")).toBeInTheDocument();
    expect(within(dialog).getByText("Estado del turno")).toBeInTheDocument();
    expect(within(dialog).getByText("Cerrada")).toBeInTheDocument();
    expect(within(dialog).getByText("Monto inicial")).toBeInTheDocument();
    expect(dialog).toHaveTextContent(/\$\s?250\.000/);
    expect(dialog).toHaveTextContent(/-\$\s?5\.000/);
    expect(within(dialog).getByText("Apertura")).toBeInTheDocument();
    expect(within(dialog).getByText("Cierre")).toBeInTheDocument();

    await user.click(
      within(dialog).getAllByRole("button", { name: "Cerrar" }).at(-1)!,
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  // --- Arreglos (rojo antes de migrar) ---

  it("busca '21/11' y encuentra el turno de esa fecha", async () => {
    mockData();
    const { user } = await renderPage();

    await user.type(
      screen.getByRole("textbox", { name: "Buscar turnos" }),
      "21/11",
    );

    expect(dataRows()).toHaveLength(1);
    expect(
      within(dataRows()[0]).getAllByText(/21 de noviembre/)[0],
    ).toBeInTheDocument();
  });

  it("la búsqueda es por inicio de palabra: 'bierta' no encuentra 'abierta'", async () => {
    mockData();
    const { user } = await renderPage();

    await user.type(
      screen.getByRole("textbox", { name: "Buscar turnos" }),
      "bierta",
    );

    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
  });
});
