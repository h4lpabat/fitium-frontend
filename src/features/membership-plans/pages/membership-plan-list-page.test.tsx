import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { editPlan, getMembershipPlans } from "@/features/membership-plans/api/membership-plan.api";
import { renderWithProviders } from "@/shared/test/render";
import { getVisibleRange } from "@/shared/test/table";

import { MembershipPlanList } from "./membership-plan-list-page";

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

vi.mock("@/features/membership-plans/api/membership-plan.api", () => ({
  getMembershipPlans: vi.fn(),
  editPlan: vi.fn(),
  changeStatusPlan: vi.fn(),
  getPlanErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<typeof import("sonner")>()),
  toast,
}));

type User = ReturnType<typeof renderWithProviders>["user"];

const plan = {
  id: "plan-1",
  name: "Mensual",
  price: 50000,
  status: true,
  durationDays: 30,
  durationMonths: 1,
};

const catalog = [
  plan,
  {
    id: "plan-2",
    name: "Anual",
    price: 400000,
    status: false,
    durationDays: 0,
    durationMonths: 12,
  },
  {
    id: "plan-3",
    name: "Trimestral",
    price: 120000,
    status: true,
    durationDays: 0,
    durationMonths: 3,
  },
];

const manyPlans = Array.from({ length: 12 }, (_, index) => ({
  ...plan,
  id: `plan-${index + 1}`,
  name: `Plan ${String(index + 1).padStart(2, "0")}`,
}));

/** Nombres de la columna «Nombre» en el orden en que se ven. */
function visibleNames() {
  const table = screen.getByRole("table");
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("button")[0].textContent);
}

function getStatusFilter() {
  return screen.getByRole("group", { name: "Filtrar por estado" });
}

/** The line under the name, the only secondary fact of a row on phones. */
function secondaryLine(name: RegExp) {
  return screen
    .getByRole("row", { name })
    .querySelector('[data-slot="row-duration"]')?.textContent;
}

async function openEditDialog() {
  const view = renderWithProviders(<MembershipPlanList />);
  await view.user.click(
    await screen.findByRole("button", { name: "Editar Mensual" }),
  );
  const priceInput = await screen.findByLabelText("Precio del plan");
  return { ...view, priceInput };
}

async function openEdit(user: User, name = "Mensual") {
  const button = await screen.findByRole("button", { name: `Editar ${name}` });
  await user.click(button);
  const dialog = await screen.findByRole("dialog", { name: "Editar plan" });
  return { button, dialog };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("MembershipPlanList - lista", () => {
  beforeEach(() => {
    vi.mocked(getMembershipPlans).mockResolvedValue(catalog);
  });

  it("muestra cada plan con precio, estado, métricas y el título accesible de la tabla", async () => {
    renderWithProviders(<MembershipPlanList />);

    expect(
      await screen.findByRole("table", { name: "Listado de planes" }),
    ).toBeInTheDocument();
    expect(visibleNames()).toEqual(["Anual", "Mensual", "Trimestral"]);

    const anual = screen.getByRole("row", { name: /Anual/ });
    expect(within(anual).getByText(/400\.000/)).toBeInTheDocument();
    expect(within(anual).getByText("Inactivo")).toBeInTheDocument();
    expect(
      within(anual).getByRole("button", { name: "Más acciones para Anual" }),
    ).toBeInTheDocument();
    expect(
      within(anual).getByRole("button", { name: "Editar Anual" }),
    ).toBeInTheDocument();

    expect(
      within(getStatusFilter())
        .getAllByRole("button")
        .map((option) => option.textContent),
    ).toEqual(["Todos 3", "Activos 2", "Inactivos 1"]);
    expect(
      screen.getByRole("heading", { name: "Listado de planes" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nuevo plan" })).toBeInTheDocument();
  });

  it("muestra la duración en meses", async () => {
    renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");

    expect(
      within(screen.getByRole("row", { name: /Trimestral/ })).getByRole("cell", {
        name: "3 meses",
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("row", { name: /Anual/ })).getByRole("cell", {
        name: "12 meses",
      }),
    ).toBeInTheDocument();
  });

  it("muestra «Cargando planes» mientras llega la primera respuesta", async () => {
    vi.mocked(getMembershipPlans).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<MembershipPlanList />);

    expect(await screen.findByText("Cargando planes")).toBeInTheDocument();
  });

  it("empieza en orden alfabético y ordena por nombre, por precio o con un solo botón", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");
    expect(screen.getByRole("columnheader", { name: /Nombre/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );

    await user.click(screen.getByRole("button", { name: /^Nombre/ }));
    expect(visibleNames()).toEqual(["Trimestral", "Mensual", "Anual"]);

    await user.click(screen.getByRole("button", { name: "Z–A, cambiar el orden" }));
    expect(visibleNames()).toEqual(["Anual", "Mensual", "Trimestral"]);

    await user.click(screen.getByRole("button", { name: /^Precio/ }));
    expect(visibleNames()).toEqual(["Mensual", "Trimestral", "Anual"]);
  });

  it("filters with the figures", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");

    const inactiveOption = within(getStatusFilter()).getByRole("button", {
      name: "Inactivos 1",
    });
    await user.click(inactiveOption);

    expect(inactiveOption).toHaveAttribute("aria-pressed", "true");
    expect(visibleNames()).toEqual(["Anual"]);
  });

  it("offers the way back when the filter and the search leave nothing", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");
    await user.click(
      within(getStatusFilter()).getByRole("button", { name: "Inactivos 1" }),
    );
    await user.type(screen.getByRole("textbox", { name: "Buscar planes" }), "zzz");

    await user.click(screen.getByRole("button", { name: "Ver todos los planes" }));

    expect(visibleNames()).toHaveLength(3);
    expect(screen.getByRole("textbox", { name: "Buscar planes" })).toHaveValue("");
    expect(screen.getByRole("heading", { name: "Listado de planes" })).toHaveFocus();
  });

  it("shows the duration under the name and says when the plan is inactive", async () => {
    renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");

    expect(secondaryLine(/Trimestral/)).toBe("3 meses");
    expect(secondaryLine(/Anual/)).toBe("Inactivo · 12 meses");
  });

  it("opens the edit form from the plan name and returns the focus to it", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const nameButton = await screen.findByRole("button", { name: "Mensual" });

    await user.click(nameButton);
    const dialog = await screen.findByRole("dialog", { name: "Editar plan" });
    await user.keyboard("{Escape}");

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(nameButton).toHaveFocus());
  });

  it("edits also from the row menu and returns the focus to its button", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const menuButton = await screen.findByRole("button", {
      name: "Más acciones para Mensual",
    });

    await user.click(menuButton);
    await user.click(await screen.findByRole("menuitem", { name: "Editar" }));
    const dialog = await screen.findByRole("dialog", { name: "Editar plan" });
    await user.keyboard("{Escape}");

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(menuButton).toHaveFocus());
  });

  it("explains an empty status when nothing was searched", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue([plan]);
    const { user } = renderWithProviders(<MembershipPlanList />);

    await user.click(await screen.findByRole("button", { name: "Inactivos 0" }));

    expect(screen.getByText("No hay planes en este estado.")).toBeInTheDocument();
  });

  it("keeps the chosen status after a failed reload", async () => {
    const { user, queryClient } = renderWithProviders(<MembershipPlanList />);
    await user.click(await screen.findByRole("button", { name: "Inactivos 1" }));

    vi.mocked(getMembershipPlans).mockRejectedValueOnce(new Error("red caída"));
    void queryClient.invalidateQueries({ queryKey: ["plans"] });
    await screen.findByText("No pudimos cargar los planes");
    await user.click(screen.getByRole("button", { name: /Reintentar/ }));

    await screen.findByRole("table");
    expect(visibleNames()).toEqual(["Anual"]);
  });

  it("busca por nombre y, sin coincidencias, muestra «Sin resultados»", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");
    const search = screen.getByRole("textbox", { name: "Buscar planes" });

    await user.type(search, "mens");
    expect(visibleNames()).toEqual(["Mensual"]);

    await user.clear(search);
    await user.type(search, "zzz");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("Sin resultados")).toBeInTheDocument();
    expect(
      screen.getByText(
        "No hay planes que coincidan con la búsqueda y el estado elegidos.",
      ),
    ).toBeInTheDocument();
  });

  it("pagina de 10 en 10 y al buscar vuelve a la primera página", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue(manyPlans);
    const { user, container } = renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");

    expect(visibleNames()).toHaveLength(10);
    expect(getVisibleRange(container)).toContain("Mostrando 1–10 de 12");

    await user.click(screen.getByLabelText("Ir a la página 2"));
    expect(visibleNames()).toEqual(["Plan 11", "Plan 12"]);
    expect(getVisibleRange(container)).toContain("Mostrando 11–12 de 12");

    await user.type(screen.getByRole("textbox", { name: "Buscar planes" }), "plan");
    expect(visibleNames()).toHaveLength(10);
    expect(visibleNames()[0]).toBe("Plan 01");
  });

  it("sin planes muestra el estado vacío y oculta las métricas", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue([]);
    renderWithProviders(<MembershipPlanList />);

    expect(await screen.findByText("Todavía no hay planes")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtrar por estado" })).toBeNull();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nuevo plan" })).toBeInTheDocument();
  });

  it("si la carga falla muestra el error y «Reintentar» vuelve a cargar", async () => {
    vi.mocked(getMembershipPlans).mockRejectedValueOnce(new Error("red caída"));
    const { user } = renderWithProviders(<MembershipPlanList />);

    expect(
      await screen.findByText("No pudimos cargar los planes"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Revisa tu conexión e inténtalo de nuevo."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtrar por estado" })).toBeNull();

    await user.click(screen.getByRole("button", { name: /Reintentar/ }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(getMembershipPlans).toHaveBeenCalledTimes(2);
  });
});

describe("PlanEditDialog (editar el plan)", () => {
  beforeEach(() => {
    vi.mocked(getMembershipPlans).mockResolvedValue([plan]);
    vi.mocked(editPlan).mockResolvedValue({ ...plan, price: 45000 });
  });

  it("carga el nombre actual, guarda el nombre nuevo, avisa y devuelve el foco a la fila", async () => {
    vi.mocked(editPlan).mockResolvedValue({ ...plan, name: "Mensual Plus" });
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { button, dialog } = await openEdit(user);

    const input = within(dialog).getByLabelText("Nombre del plan");
    expect(input).toHaveValue("Mensual");
    await user.clear(input);
    await user.type(input, "Mensual Plus");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editPlan).toHaveBeenCalledTimes(1);
    expect(editPlan).toHaveBeenCalledWith("plan-1", "Mensual Plus", 50000);
    expect(toast.success).toHaveBeenCalledWith(
      "Plan actualizado",
      expect.anything(),
    );
    await waitFor(() => expect(getMembershipPlans).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(button).toHaveFocus());
  });

  it("si el servidor rechaza, muestra el error dentro del diálogo, que sigue abierto", async () => {
    vi.mocked(editPlan).mockRejectedValue(new Error("duplicado"));
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user);

    const input = within(dialog).getByLabelText("Nombre del plan");
    await user.clear(input);
    await user.type(input, "Mensual Plus");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    expect(
      await within(dialog).findByText("No pudimos editar el plan"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Revisa el nombre e inténtalo de nuevo."),
    ).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
    expect(editPlan).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["", "El nombre del plan es obligatorio."],
    ["   ", "El nombre del plan es obligatorio."],
    ["ab", "El nombre del plan debe tener al menos 3 caracteres."],
    ["x".repeat(81), "El nombre del plan no puede superar los 80 caracteres."],
    ["Plan <VIP>", "El nombre del plan contiene caracteres no permitidos."],
  ])("valida el nombre «%s» sin llamar al servidor", async (value, message) => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user);
    const input = within(dialog).getByLabelText("Nombre del plan");

    await user.clear(input);
    if (value) {
      await user.type(input, value);
    }
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    expect(await within(dialog).findByText(message)).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(message);
    expect(editPlan).not.toHaveBeenCalled();
  });

  it("acepta un nombre de 80 caracteres, el máximo del servidor", async () => {
    const longName = "x".repeat(80);
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user);
    const input = within(dialog).getByLabelText("Nombre del plan");

    await user.clear(input);
    await user.type(input, longName);
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(editPlan).toHaveBeenCalledWith("plan-1", longName, 50000),
    );
  });

  it("un plan con nombre largo (61 caracteres) se puede editar cambiando solo el precio", async () => {
    const longPlan = {
      ...plan,
      name: "Plan familiar fin de semana con acceso a piscina y zona húmeda",
    };
    vi.mocked(getMembershipPlans).mockResolvedValue([longPlan]);
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user, longPlan.name);
    const priceInput = within(dialog).getByLabelText("Precio del plan");

    await user.clear(priceInput);
    await user.type(priceInput, "60000");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(editPlan).toHaveBeenCalledWith("plan-1", longPlan.name, 60000),
    );
  });

  it.each([
    ["2999", "El precio mínimo es 3.000."],
    ["1500001", "El precio máximo es 1.500.000."],
  ])("con el precio %s muestra el límite del servidor y no guarda", async (text, message) => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.type(priceInput, text);
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(editPlan).not.toHaveBeenCalled();
  });

  it("al volver a abrir otra fila carga su nombre y su precio", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue(catalog);
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user);
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "Editar Anual" }));
    const next = await screen.findByRole("dialog", { name: "Editar plan" });

    expect(within(next).getByLabelText("Nombre del plan")).toHaveValue("Anual");
    expect(within(next).getByLabelText("Precio del plan")).toHaveValue("400.000");
  });

  it("guarda un precio nuevo enviándolo como número entero", async () => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.type(priceInput, "45000");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(editPlan).toHaveBeenCalledTimes(1));
    expect(editPlan).toHaveBeenCalledWith("plan-1", "Mensual", 45000);
    expect(screen.queryByText("Ingresa un precio válido.")).toBeNull();
  });

  it("muestra el precio actual del plan al abrir", async () => {
    const { priceInput } = await openEditDialog();

    expect(priceInput).toHaveValue("50.000");
  });

  it("con el precio vacío muestra error y no guarda", async () => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Ingresa el precio.")).toBeInTheDocument();
    expect(editPlan).not.toHaveBeenCalled();
  });

  it("con precio cero muestra error y no guarda", async () => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.type(priceInput, "0");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("El precio mínimo es 3.000."),
    ).toBeInTheDocument();
    expect(editPlan).not.toHaveBeenCalled();
  });

  it("el precio apunta con aria-describedby a su propio error", async () => {
    const { user, priceInput } = await openEditDialog();

    await user.clear(priceInput);
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    const error = await screen.findByText("Ingresa el precio.");
    expect(error).toHaveAttribute("id", "plan-edit-price-error");
    expect(priceInput).toHaveAttribute(
      "aria-describedby",
      "plan-edit-price-error",
    );
    expect(priceInput).toHaveAttribute("aria-invalid", "true");
  });

  it("sin errores el precio no tiene aria-describedby y el foco inicial es el nombre", async () => {
    const { priceInput } = await openEditDialog();

    expect(priceInput).not.toHaveAttribute("aria-describedby");
    expect(screen.getByLabelText("Nombre del plan")).toHaveFocus();
  });

  it.each([["45.00"], ["4500,50"], ["1.500,000"], ["1.500.00"]])(
    "con el precio %s no guarda y pide pesos enteros",
    async (text) => {
      const { user, priceInput } = await openEditDialog();

      await user.clear(priceInput);
      await user.type(priceInput, text);
      await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

      expect(
        await screen.findByText(
          "El precio debe ser un número entero en pesos, sin centavos.",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText("Ingresa el precio.")).toBeNull();
      expect(priceInput).toHaveValue(text);
      expect(editPlan).not.toHaveBeenCalled();
    },
  );
});

/*
 * Comportamientos que la migración cambia a propósito (decisiones del usuario
 * y hallazgos de la auditoría: P3-12, P3-16, P3-39 y las piezas compartidas).
 */
describe("MembershipPlanList - comportamientos nuevos", () => {
  beforeEach(() => {
    vi.mocked(getMembershipPlans).mockResolvedValue(catalog);
    vi.mocked(editPlan).mockResolvedValue(plan);
  });

  it("busca por INICIO de palabra: «activo» no encuentra inactivos ni «ensual» encuentra «Mensual»", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");
    const search = screen.getByRole("textbox", { name: "Buscar planes" });

    await user.type(search, "activo");
    expect(visibleNames()).toEqual(["Mensual", "Trimestral"]);

    await user.clear(search);
    await user.type(search, "inac");
    expect(visibleNames()).toEqual(["Anual"]);

    await user.clear(search);
    await user.type(search, "ensual");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("anuncia el resultado de la búsqueda y el rango en una única región de estado", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue(manyPlans);
    const { user } = renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Mostrando 1–10 de 12 resultados",
    );

    await user.type(screen.getByRole("textbox", { name: "Buscar planes" }), "zzz");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sin resultados para «zzz»",
    );
  });

  it("la duración muestra los meses (y no el OR de bits con los días)", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue([
      plan,
      {
        ...plan,
        id: "plan-9",
        name: "Quincenal",
        durationMonths: 0,
        durationDays: 15,
      },
      {
        ...plan,
        id: "plan-8",
        name: "Diario",
        durationMonths: 0,
        durationDays: 1,
      },
    ]);
    renderWithProviders(<MembershipPlanList />);
    await screen.findByRole("table");

    const rowText = (name: RegExp) =>
      within(screen.getByRole("row", { name })).getAllByRole("cell")[2]
        .textContent;
    expect(rowText(/Mensual/)).toBe("1 mes");
    expect(rowText(/Quincenal/)).toBe("15 días");
    expect(rowText(/Diario/)).toBe("1 día");
  });

  it("corrige las erratas del estado vacío", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue([]);
    renderWithProviders(<MembershipPlanList />);

    expect(
      await screen.findByText(
        "Crea tu primer plan para empezar a organizar las membresías.",
      ),
    ).toBeInTheDocument();
  });

  it("corrige las erratas del diálogo de edición", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user);

    expect(
      within(dialog).getByText("Cambia el nombre o el precio de este plan."),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Nombre del plan")).toHaveAttribute(
      "placeholder",
      "Ej. Mensual, Anual…",
    );
  });

  it("el aviso de éxito de la edición dice qué plan se guardó", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user);
    const input = within(dialog).getByLabelText("Nombre del plan");
    await user.clear(input);
    await user.type(input, "Mensual Plus");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Plan actualizado", {
        description: "Los cambios de «Mensual plus» se guardaron.",
      }),
    );
  });

  it("si editar falla, el error se ve una sola vez dentro del diálogo y no en un aviso flotante", async () => {
    vi.mocked(editPlan).mockRejectedValue(new Error("duplicado"));
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user);
    const input = within(dialog).getByLabelText("Nombre del plan");
    await user.clear(input);
    await user.type(input, "Mensual Plus");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    const alerts = await within(dialog).findAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent("No pudimos editar el plan");
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("guardar sin cambios (ni con espacios sobrantes) no llama al servidor: avisa «Sin cambios» y cierra", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { button, dialog } = await openEdit(user);
    await user.type(within(dialog).getByLabelText("Nombre del plan"), "  ");
    await user.click(
      within(dialog).getByRole("button", { name: "Guardar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(editPlan).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith("Sin cambios", expect.anything());
    await waitFor(() => expect(button).toHaveFocus());
  });

  it("cerrar con cambios sin guardar pide confirmación; «Seguir editando» conserva lo escrito", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { dialog } = await openEdit(user);
    const input = within(dialog).getByLabelText("Nombre del plan");
    await user.type(input, " Plus");

    await user.keyboard("{Escape}");
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Descartar los cambios?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Seguir editando" }),
    );

    await waitFor(() => expect(confirm).not.toBeInTheDocument());
    expect(dialog).toBeInTheDocument();
    expect(input).toHaveValue("Mensual Plus");
  });

  it("«Descartar cambios» cierra y devuelve el foco a la fila; al reabrir vuelve el valor original", async () => {
    const { user } = renderWithProviders(<MembershipPlanList />);
    const { button, dialog } = await openEdit(user);
    await user.type(within(dialog).getByLabelText("Nombre del plan"), " Plus");

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    const confirm = await screen.findByRole("alertdialog", {
      name: "¿Descartar los cambios?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Descartar cambios" }),
    );

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());

    const { dialog: reopened } = await openEdit(user);
    expect(within(reopened).getByLabelText("Nombre del plan")).toHaveValue(
      "Mensual",
    );
  });
});
