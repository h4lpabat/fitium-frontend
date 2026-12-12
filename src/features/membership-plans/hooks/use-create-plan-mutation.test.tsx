import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createMembershipPlan,
  getMembershipPlans,
  PlanResponseContractError,
} from "@/features/membership-plans/api/membership-plan.api";
import { createTestQueryClient } from "@/shared/test/render";

import type { MembershipPlan } from "../types/membership-plan";
import type { PlanCreateFormValues } from "../types/plan-create-form";
import { useCreatePlanMutation } from "./use-create-plan-mutation";

vi.mock(
  "@/features/membership-plans/api/membership-plan.api",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("@/features/membership-plans/api/membership-plan.api")
    >()),
    createMembershipPlan: vi.fn(),
    getMembershipPlans: vi.fn(),
  }),
);

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

const monthlyPlan: MembershipPlan = {
  id: "plan-1",
  name: "Mensual",
  price: 50000,
  status: true,
  durationDays: 0,
  durationMonths: 1,
};

const biweeklyValues: PlanCreateFormValues = {
  name: "Quincenal",
  price: 35000,
  duration: { value: 15, unit: "days" },
};

const createdBiweekly: MembershipPlan = {
  id: "plan-9",
  name: "Quincenal",
  price: 35000,
  status: true,
  durationDays: 15,
  durationMonths: 0,
};

const requestConfig = {
  method: "post",
  url: "/membership-plans",
  headers: new AxiosHeaders(),
};

/** Connection lost after sending: the plan may or may not exist. */
function networkError() {
  return new AxiosError("Network Error", "ERR_NETWORK", requestConfig);
}

function serverError(status: number, message: string) {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", requestConfig, null, {
    status,
    statusText: "",
    headers: {},
    config: requestConfig,
    data: { success: false, statusCode: status, code: "X", message },
  });
}

function setup(cachedPlans: MembershipPlan[] = [monthlyPlan]) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(["plans"], cachedPlans);
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const onCreated = vi.fn();
  const onNameConflict = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useCreatePlanMutation({ onCreated, onNameConflict }),
    { wrapper },
  );
  return { result, queryClient, invalidateQueries, onCreated, onNameConflict };
}

/** The list read right before sending, then what every later read returns. */
function listAfterSend(plans: MembershipPlan[]) {
  vi.mocked(getMembershipPlans)
    .mockResolvedValueOnce([monthlyPlan])
    .mockResolvedValue(plans);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getMembershipPlans).mockResolvedValue([monthlyPlan]);
});

describe("useCreatePlanMutation", () => {
  it("creates the plan with one duration, toasts «Plan creado», refreshes plans and calls onCreated", async () => {
    vi.mocked(createMembershipPlan).mockResolvedValue(createdBiweekly);
    const { result, invalidateQueries, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(createMembershipPlan).toHaveBeenCalledWith({
      name: "Quincenal",
      price: 35000,
      durationDays: 15,
    });
    expect(toast.success).toHaveBeenCalledWith("Plan creado", {
      description: "«Quincenal» ya está disponible para vender.",
    });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["plans"] });
    expect(result.current.errorMessage).toBeNull();
  });

  it("ignores a second submit while the first one is still saving", async () => {
    vi.mocked(createMembershipPlan).mockReturnValue(new Promise(() => {}));
    const { result } = setup();

    act(() => {
      result.current.submit(biweeklyValues);
      result.current.submit(biweeklyValues);
    });
    act(() => result.current.submit(biweeklyValues));

    await waitFor(() => expect(result.current.isPending).toBe(true));
    expect(createMembershipPlan).toHaveBeenCalledTimes(1);
  });

  it("blocks a name already in the list (ignoring case) without calling the server", async () => {
    const { result, onNameConflict } = setup();

    act(() => result.current.submit({ ...biweeklyValues, name: "mensual" }));

    await waitFor(() =>
      expect(onNameConflict).toHaveBeenCalledWith(
        "Ya existe un plan con este nombre.",
      ),
    );
    expect(createMembershipPlan).not.toHaveBeenCalled();
  });

  it("re-reads the list before sending: a plan another device just created blocks the name", async () => {
    vi.mocked(getMembershipPlans).mockResolvedValue([
      monthlyPlan,
      createdBiweekly,
    ]);
    const { result, onNameConflict } = setup([monthlyPlan]);

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() =>
      expect(onNameConflict).toHaveBeenCalledWith(
        "Ya existe un plan con este nombre.",
      ),
    );
    expect(createMembershipPlan).not.toHaveBeenCalled();
  });

  it("if the list cannot be read before sending, does not send and asks to retry", async () => {
    vi.mocked(getMembershipPlans).mockRejectedValueOnce(networkError());
    vi.mocked(createMembershipPlan).mockResolvedValue(createdBiweekly);
    const { result, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "No pudimos revisar la lista de planes para evitar duplicados. Revisa tu conexión e inténtalo de nuevo.",
      ),
    );
    expect(createMembershipPlan).not.toHaveBeenCalled();
    expect(result.current.isPending).toBe(false);

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(createMembershipPlan).toHaveBeenCalledTimes(1);
  });

  it("reports a 409 from the server as a name conflict, not as a general error", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(
      serverError(409, "Registro duplicado"),
    );
    const { result, onNameConflict, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() =>
      expect(onNameConflict).toHaveBeenCalledWith(
        "Ya existe un plan con este nombre.",
      ),
    );
    expect(result.current.errorMessage).toBeNull();
    expect(onCreated).not.toHaveBeenCalled();
  });

  it("shows the server message for a definite rejection", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(
      serverError(400, "El precio mínimo es 3.000"),
    );
    const { result, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe("El precio mínimo es 3.000"),
    );
    expect(onCreated).not.toHaveBeenCalled();
    // Only the duplicate check before sending; no verification afterwards.
    expect(getMembershipPlans).toHaveBeenCalledTimes(1);
  });

  it("after a lost connection re-reads the list and, if the plan is there, finishes without sending again", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(networkError());
    listAfterSend([
      monthlyPlan,
      createdBiweekly,
    ]);
    const { result, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(toast.success).toHaveBeenCalledWith("Plan creado", {
      description: "Comprobamos que «Quincenal» quedó guardado.",
    });
    expect(createMembershipPlan).toHaveBeenCalledTimes(1);
  });

  it("after a lost connection, a new same-name plan with another price is not taken as ours", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(networkError());
    listAfterSend([
      monthlyPlan,
      { ...createdBiweekly, price: 70000 },
    ]);
    const { result, onCreated, onNameConflict } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() =>
      expect(onNameConflict).toHaveBeenCalledWith(
        "Ya existe un plan con este nombre.",
      ),
    );
    expect(onCreated).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("after a lost connection, if the plan is not in the list, says it was not found and lets the user send again", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValueOnce(networkError());
    listAfterSend([monthlyPlan]);
    const { result, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "No encontramos el plan en la lista. Puede que no se haya guardado; revisa la lista antes de crearlo de nuevo.",
      ),
    );
    expect(result.current.isPending).toBe(false);

    vi.mocked(createMembershipPlan).mockResolvedValueOnce(createdBiweekly);
    act(() => result.current.submit(biweeklyValues));

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(createMembershipPlan).toHaveBeenCalledTimes(2);
  });

  it("if the check also fails, warns and checks again before any resend (no duplicate)", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(networkError());
    vi.mocked(getMembershipPlans)
      .mockResolvedValueOnce([monthlyPlan])
      .mockRejectedValueOnce(networkError());
    const { result, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(
        "No pudimos confirmar si el plan se guardó. Al volver a intentarlo lo comprobaremos primero para no crearlo dos veces.",
      ),
    );

    vi.mocked(getMembershipPlans).mockResolvedValueOnce([
      monthlyPlan,
      createdBiweekly,
    ]);
    act(() => result.current.submit(biweeklyValues));

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(createMembershipPlan).toHaveBeenCalledTimes(1);
  });

  it("after an unverified failure, a retry with edited values is a new attempt (the edits are not dropped)", async () => {
    vi.mocked(createMembershipPlan)
      .mockRejectedValueOnce(networkError())
      .mockResolvedValueOnce({ ...createdBiweekly, id: "plan-10", name: "Quincenal Plus" });
    vi.mocked(getMembershipPlans)
      .mockResolvedValueOnce([monthlyPlan])
      .mockRejectedValueOnce(networkError())
      .mockResolvedValue([monthlyPlan, createdBiweekly]);
    const { result, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));
    await waitFor(() =>
      expect(result.current.errorMessage).toMatch(/No pudimos confirmar/),
    );

    act(() =>
      result.current.submit({ ...biweeklyValues, name: "Quincenal Plus" }),
    );

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(createMembershipPlan).toHaveBeenLastCalledWith({
      name: "Quincenal Plus",
      price: 35000,
      durationDays: 15,
    });
    expect(toast.success).not.toHaveBeenCalledWith(
      "Plan creado",
      expect.objectContaining({
        description: "Comprobamos que «Quincenal» quedó guardado.",
      }),
    );
  });

  it.each([502, 503, 504])(
    "treats a gateway %s as uncertain: re-reads the list and finishes without sending again",
    async (status) => {
      vi.mocked(createMembershipPlan).mockRejectedValue(
        serverError(status, "Bad Gateway"),
      );
      listAfterSend([
        monthlyPlan,
        createdBiweekly,
      ]);
      const { result, onCreated } = setup();

      act(() => result.current.submit(biweeklyValues));

      await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
      expect(createMembershipPlan).toHaveBeenCalledTimes(1);
    },
  );

  it("treats a 2xx with an unreadable body as uncertain and checks the list", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(
      new PlanResponseContractError(new Error("bad body")),
    );
    listAfterSend([
      monthlyPlan,
      createdBiweekly,
    ]);
    const { result, onCreated } = setup();

    act(() => result.current.submit(biweeklyValues));

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(createMembershipPlan).toHaveBeenCalledTimes(1);
  });

  it("reset clears the error and the pending check", async () => {
    vi.mocked(createMembershipPlan).mockRejectedValue(networkError());
    vi.mocked(getMembershipPlans)
      .mockResolvedValueOnce([monthlyPlan])
      .mockRejectedValue(networkError());
    const { result } = setup();

    act(() => result.current.submit(biweeklyValues));
    await waitFor(() => expect(result.current.errorMessage).not.toBeNull());

    act(() => result.current.reset());

    expect(result.current.errorMessage).toBeNull();
  });
});
