import { onlineManager } from "@tanstack/react-query";
import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/shared/test/render";
import {
  INVENTORY_MOVEMENTS_QUERY_KEY,
  type InventoryMovementFilters,
  type InventoryMovementSummary,
} from "@/features/inventory/types/inventory.type";

import { InventoryMovements } from "./inventory-movements-page";

const { getInventoryMovements, getProducts } = vi.hoisted(() => ({
  getInventoryMovements: vi.fn(),
  getProducts: vi.fn(),
}));

vi.mock("@/features/inventory/api/inventory.api", () => ({
  getInventoryMovements,
  getInventoryErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

vi.mock("@/features/products/api/product.api", () => ({
  getProducts,
}));

const product = {
  id: "prod-1",
  name: "Proteína whey",
  price: 120000,
  stock: 10,
  isActive: true,
  category: { id: "cat-1", name: "Suplementos" },
};

const movements: InventoryMovementSummary[] = [
  {
    id: "mov-1",
    productId: "prod-1",
    quantity: 5,
    type: "IN",
    createdAt: "2026-03-12T10:00:00.000Z",
  },
  {
    id: "mov-2",
    productId: "prod-1",
    quantity: -2,
    type: "SALE",
    createdAt: "2026-03-13T10:00:00.000Z",
  },
];

type User = ReturnType<typeof renderWithProviders>["user"];

/** The product filter is the one that asks the server again; the type is not. */
async function filterByProduct(user: User, optionName = "Proteína whey") {
  const trigger = await screen.findByRole("combobox", { name: "Filtrar por producto" });
  await waitFor(() => expect(trigger).toBeEnabled());
  await user.click(trigger);
  await user.click(await screen.findByRole("option", { name: optionName }));
}

function typeOptions() {
  return within(screen.getByRole("group", { name: "Filtrar por tipo" }))
    .getAllByRole("button")
    .map((option) => option.textContent);
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function statusWithText(text: string) {
  return screen
    .getAllByRole("status")
    .find((element) => element.textContent?.trim() === text);
}

describe("InventoryMovements - accesibilidad", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
    getInventoryMovements.mockImplementation(
      (filters: InventoryMovementFilters = {}) =>
        Promise.resolve(
          filters.productId ? [] : movements,
        ),
    );
  });

  it("anuncia el número de resultados en una región de estado", async () => {
    renderWithProviders(<InventoryMovements />);

    await screen.findByRole("heading", { name: "Movimientos registrados" });
    await waitFor(() => expect(statusWithText("2 resultados")).toBeDefined());
  });

  it("los selectores de fecha incluyen la etiqueta y el valor en su nombre", async () => {
    renderWithProviders(<InventoryMovements />);

    expect(
      await screen.findByRole("button", { name: "Desde Sin límite" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Hasta Sin límite" }),
    ).toBeInTheDocument();
  });

  it("anuncia «sin resultados» y tras «Limpiar filtros» el foco no cae en body", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    await filterByProduct(user);
    await waitFor(() =>
      expect(
        statusWithText("Sin movimientos con estos filtros"),
      ).toBeDefined(),
    );

    const clearButtons = screen.getAllByRole("button", {
      name: /limpiar filtros/i,
    });
    await user.click(clearButtons[clearButtons.length - 1]);

    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /limpiar filtros/i }),
      ).not.toBeInTheDocument(),
    );
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole("heading", { name: "Movimientos registrados" })).toHaveFocus();
  });

  it("Reintentar no se deshabilita, no relanza y al cargar enfoca la lista", async () => {
    const retry = deferred<InventoryMovementSummary[]>();
    getInventoryMovements
      .mockRejectedValueOnce(new Error("sin red"))
      .mockImplementationOnce(() => retry.promise);

    const { user } = renderWithProviders(<InventoryMovements />);

    const button = await screen.findByRole("button", { name: /reintentar/i });
    await user.click(button);

    await waitFor(() =>
      expect(button).toHaveAttribute("aria-disabled", "true"),
    );
    expect(button).toBeEnabled();
    expect(button).toHaveFocus();
    expect(statusWithText("Cargando…")).toBeDefined();

    await user.click(button);
    expect(getInventoryMovements).toHaveBeenCalledTimes(2);

    await act(async () => {
      retry.resolve(movements);
      await retry.promise;
    });

    const heading = await screen.findByRole("heading", {
      name: "Movimientos registrados",
    });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(document.activeElement).not.toBe(document.body);
  });

  it("el número de resultados se anuncia una sola vez (la paginación no es región viva)", async () => {
    renderWithProviders(<InventoryMovements />);

    await waitFor(() => expect(statusWithText("2 resultados")).toBeDefined());
    const announcers = screen
      .getAllByRole("status")
      .filter((element) => /resultado|Mostrando/.test(element.textContent ?? ""));
    expect(announcers).toHaveLength(1);
    expect(screen.getByText(/Mostrando/)).toBeInTheDocument();
  });

  describe("reintentar tras un error al cambiar un filtro (datos previos)", () => {
    function failFilteredOnce(retry: ReturnType<typeof deferred<InventoryMovementSummary[]>>) {
      let filteredCalls = 0;
      getInventoryMovements.mockImplementation(
        (filters: InventoryMovementFilters = {}) => {
          if (!filters.productId) return Promise.resolve(movements);
          filteredCalls += 1;
          return filteredCalls === 1
            ? Promise.reject(new Error("Fallo al filtrar"))
            : retry.promise;
        },
      );
    }

    it("mantiene el error estable, no muestra la tabla vieja y si vuelve a fallar el foco no cae en body", async () => {
      const retry = deferred<InventoryMovementSummary[]>();
      failFilteredOnce(retry);
      const { user } = renderWithProviders(<InventoryMovements />);

      await filterByProduct(user);
      const button = await screen.findByRole("button", { name: /reintentar/i });
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent("Fallo al filtrar");

      await user.click(button);

      await waitFor(() =>
        expect(button).toHaveAttribute("aria-disabled", "true"),
      );
      expect(button).toBeInTheDocument();
      expect(button).toHaveFocus();
      expect(
        screen.queryByRole("heading", { name: "Movimientos registrados" }),
      ).not.toBeInTheDocument();
      // Nor the units of the previous filter above the error.
      expect(screen.queryByText(/^Unidades:/)).not.toBeInTheDocument();
      expect(screen.getByRole("alert")).toBe(alert);
      expect(alert).toHaveTextContent("Fallo al filtrar");

      await act(async () => {
        retry.reject(new Error("Fallo al filtrar"));
        await retry.promise.catch(() => undefined);
      });

      await waitFor(() =>
        expect(button).toHaveAttribute("aria-disabled", "false"),
      );
      expect(button).toBeInTheDocument();
      expect(document.activeElement).not.toBe(document.body);
      expect(button).toHaveFocus();
      expect(alert).toHaveTextContent("Fallo al filtrar");
    });

    it("si el reintento funciona muestra la tabla filtrada y enfoca su encabezado", async () => {
      const retry = deferred<InventoryMovementSummary[]>();
      failFilteredOnce(retry);
      const { user } = renderWithProviders(<InventoryMovements />);

      await filterByProduct(user);
      await user.click(await screen.findByRole("button", { name: /reintentar/i }));

      await act(async () => {
        retry.resolve([movements[0]]);
        await retry.promise;
      });

      const heading = await screen.findByRole("heading", {
        name: "Movimientos registrados",
      });
      await waitFor(() => expect(heading).toHaveFocus());
      await waitFor(() => expect(statusWithText("1 resultado")).toBeDefined());
    });
  });

  it("tras limpiar filtros, los datos provisionales vacíos no muestran «Todavía no hay movimientos»", async () => {
    const { user, queryClient } = renderWithProviders(<InventoryMovements />);

    await filterByProduct(user);
    await waitFor(() =>
      expect(statusWithText("Sin movimientos con estos filtros")).toBeDefined(),
    );

    // La consulta sin filtros ya no está en caché (p. ej. la recolectó gcTime).
    queryClient.removeQueries({
      queryKey: [...INVENTORY_MOVEMENTS_QUERY_KEY, {}],
      exact: true,
    });
    const unfiltered = deferred<InventoryMovementSummary[]>();
    getInventoryMovements.mockImplementation(() => unfiltered.promise);

    const clearButtons = screen.getAllByRole("button", {
      name: /limpiar filtros/i,
    });
    await user.click(clearButtons[clearButtons.length - 1]);

    expect(screen.queryByText("Todavía no hay movimientos")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Movimientos registrados" })).toHaveFocus();

    await act(async () => {
      unfiltered.resolve(movements);
      await unfiltered.promise;
    });
    await waitFor(() => expect(statusWithText("2 resultados")).toBeDefined());
    expect(document.activeElement).not.toBe(document.body);
  });
});

function rangeText() {
  // El rango visible de la paginación (el anuncio vive en otra región).
  return screen
    .getAllByText(/Mostrando/)
    .find((element) => element.tagName === "P" && !element.closest("[role=status]"))
    ?.textContent?.replace(/\s+/g, " ")
    .trim();
}

function makeMovements(count: number): InventoryMovementSummary[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `mov-${index + 1}`,
    productId: "prod-1",
    quantity: index + 1,
    type: "IN" as const,
    createdAt: new Date(Date.UTC(2026, 2, 1 + index, 10)).toISOString(),
  }));
}

describe("InventoryMovements - caracterización", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([
      product,
      { ...product, id: "prod-2", name: "Creatina" },
    ]);
    getInventoryMovements.mockResolvedValue(movements);
  });

  it("consulta sin filtros al inicio y muestra totales y filas", async () => {
    renderWithProviders(<InventoryMovements />);

    await screen.findByRole("heading", { name: "Movimientos registrados" });
    expect(getInventoryMovements).toHaveBeenCalledWith({
      productId: undefined,
      type: undefined,
      startDate: undefined,
      endDate: undefined,
    });
    expect(typeOptions()).toEqual([
      "Todos 2",
      "Entradas 1",
      "Ventas 1",
      "Ajustes 0",
      "Cancelaciones 0",
    ]);
    expect(screen.getByText(/^Unidades:/)).toHaveTextContent(
      "Unidades: +5 ingresadas · −2 descontadas",
    );
    expect(within(screen.getByRole("table")).getAllByText("Proteína whey")).toHaveLength(2);
  });

  it("filters by type without asking the server again", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    const sales = await screen.findByRole("button", { name: "Ventas 1" });
    await user.click(sales);

    expect(sales).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(screen.getByText(/^Unidades:/)).toHaveTextContent(
      "Unidades: 0 ingresadas · −2 descontadas",
    );
    expect(typeOptions()[0]).toBe("Todos 2");
    // «Todos» already undoes it: another button would push the list down.
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).toBeNull();
    expect(getInventoryMovements).toHaveBeenCalledTimes(1);
  });

  it("shows type and date in one line under the product on phones", async () => {
    renderWithProviders(<InventoryMovements />);
    const table = await screen.findByRole("table");

    const lines = [...table.querySelectorAll("[data-slot=row-movement]")].map(
      (line) => line.textContent,
    );
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^Venta · 13 mar 2026, /);
    expect(lines[1]).toMatch(/^Entrada · 12 mar 2026, /);
  });

  it("reverses the order by date with a single button", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    await user.click(
      await screen.findByRole("button", { name: "Recientes, cambiar el orden" }),
    );

    expect(screen.getByRole("button", { name: "Antiguos, cambiar el orden" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("+5");

    // Sorted by another column, the button goes back to the newest first.
    await user.click(screen.getByRole("button", { name: /^Producto/ }));
    await user.click(screen.getByRole("button", { name: "Ordenar" }));
    expect(screen.getByRole("button", { name: "Recientes, cambiar el orden" })).toBeInTheDocument();
  });

  it("filtra por producto", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    await user.click(
      await screen.findByRole("combobox", { name: "Filtrar por producto" }),
    );
    await user.click(await screen.findByRole("option", { name: "Creatina" }));

    await waitFor(() =>
      expect(getInventoryMovements).toHaveBeenLastCalledWith(
        expect.objectContaining({ productId: "prod-2" }),
      ),
    );
  });

  it("filtra por fecha desde y la envía como día de calendario", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    await user.click(
      await screen.findByRole("button", { name: "Desde Sin límite" }),
    );
    const days = await screen.findAllByRole("gridcell");
    const day = days
      .map((cell) => cell.querySelector("button"))
      .find((button) => button?.textContent === "10");
    await user.click(day!);

    await waitFor(() =>
      expect(getInventoryMovements).toHaveBeenLastCalledWith(
        expect.objectContaining({
          startDate: expect.stringMatching(/^\d{4}-\d{2}-10$/),
        }),
      ),
    );
    expect(
      screen.getByRole("button", { name: /limpiar filtros/i }),
    ).toBeInTheDocument();
  });

  it("ordena por fecha descendente al inicio y alterna con el encabezado", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    await screen.findByRole("heading", { name: "Movimientos registrados" });
    const dateHeader = screen.getByRole("columnheader", { name: /fecha/i });
    expect(dateHeader).toHaveAttribute("aria-sort", "descending");
    const firstRow = () => screen.getAllByRole("row")[1];
    expect(firstRow()).toHaveTextContent("2");
    expect(firstRow()).not.toHaveTextContent("+5");

    await user.click(within(dateHeader).getByRole("button"));
    expect(dateHeader).toHaveAttribute("aria-sort", "ascending");
    expect(firstRow()).toHaveTextContent("+5");
    expect(
      screen.getByRole("columnheader", { name: /cantidad/i }),
    ).toHaveAttribute("aria-sort", "none");
  });

  it("pagina de 10 en 10 con 12 filas y vuelve a la página 1 al filtrar", async () => {
    getInventoryMovements.mockResolvedValue([
      ...makeMovements(11),
      { ...movements[1], id: "sale-1" },
    ]);
    const { user } = renderWithProviders(<InventoryMovements />);

    await screen.findByRole("heading", { name: "Movimientos registrados" });
    expect(screen.getAllByRole("row")).toHaveLength(11);
    expect(rangeText()).toBe("Mostrando 1–10 de 12");

    await user.click(screen.getByRole("button", { name: /siguiente/i }));
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(rangeText()).toBe("Mostrando 11–12 de 12");

    await user.click(screen.getByRole("button", { name: "Entradas 11" }));
    expect(rangeText()).toBe("Mostrando 1–10 de 11");
  });

  it("sin movimientos y sin filtros muestra el vacío general sin la tabla", async () => {
    getInventoryMovements.mockResolvedValue([]);
    renderWithProviders(<InventoryMovements />);

    expect(
      await screen.findByText("Todavía no hay movimientos"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ir a productos" }),
    ).toHaveAttribute("href", "/productos");
    expect(screen.queryByRole("group", { name: "Filtrar por tipo" })).toBeNull();
  });

  it("sin resultados con filtros muestra el vacío filtrado con 'Limpiar filtros'", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    await user.click(await screen.findByRole("button", { name: "Ajustes 0" }));
    await waitFor(() =>
      expect(
        screen.getByText(
          "No hay movimientos que coincidan con los filtros seleccionados.",
        ),
      ).toBeInTheDocument(),
    );
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("error de carga: muestra el mensaje y 'Volver a productos'", async () => {
    getInventoryMovements.mockRejectedValue(new Error("Servidor caído"));
    renderWithProviders(<InventoryMovements />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Servidor caído",
    );
    expect(
      screen.getAllByRole("link", { name: /volver a productos/i }).length,
    ).toBeGreaterThan(1);
  });

  it("mientras carga muestra 'Cargando los movimientos'", async () => {
    getInventoryMovements.mockImplementation(() => new Promise(() => {}));
    renderWithProviders(<InventoryMovements />);

    expect(
      await screen.findByText("Cargando los movimientos"),
    ).toBeInTheDocument();
  });
});

describe("InventoryMovements - sin red y recargas (pendientes 8 y 10)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([product]);
  });

  afterEach(() => {
    onlineManager.setOnline(true);
  });

  it("sin red tras un error, 'Reintentar' no se queda en 'Cargando'", async () => {
    getInventoryMovements.mockRejectedValueOnce(new Error("sin red"));
    const { user } = renderWithProviders(<InventoryMovements />);

    const button = await screen.findByRole("button", { name: /reintentar/i });
    onlineManager.setOnline(false);
    await user.click(button);

    await waitFor(() =>
      expect(button).toHaveAttribute("aria-disabled", "false"),
    );
    expect(statusWithText("Cargando…")).toBeUndefined();
  });

  it("al recargar la tabla queda ocupada, sin un anuncio aparte", async () => {
    const refetch = deferred<InventoryMovementSummary[]>();
    getInventoryMovements.mockResolvedValue(movements);
    const { user } = renderWithProviders(<InventoryMovements />);

    await screen.findByRole("table");
    getInventoryMovements.mockImplementation(() => refetch.promise);
    await filterByProduct(user);

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(
      document.querySelector('[data-slot="data-table"]'),
    ).toHaveAttribute("aria-busy", "true");

    await act(async () => {
      refetch.resolve(movements);
      await refetch.promise;
    });
  });
});

describe("InventoryMovements - product search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProducts.mockResolvedValue([
      { ...product, id: "prod-water", name: "Agua 600 ml" },
      { ...product, id: "prod-protein", name: "Proteína" },
    ]);
    getInventoryMovements.mockResolvedValue(movements);
  });

  it("finds a product by typing part of its name", async () => {
    const { user } = renderWithProviders(<InventoryMovements />);

    const trigger = await screen.findByRole("combobox", {
      name: "Filtrar por producto",
    });
    await waitFor(() => expect(trigger).toBeEnabled());
    await user.click(trigger);
    await user.type(
      screen.getByRole("combobox", { name: "Buscar producto" }),
      "prot",
    );

    expect(
      screen.queryByRole("option", { name: "Agua 600 ml" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Proteína" }));

    await waitFor(() =>
      expect(getInventoryMovements).toHaveBeenLastCalledWith(
        expect.objectContaining({ productId: "prod-protein" }),
      ),
    );
  });
});
