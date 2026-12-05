import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionExpiredError, UNCERTAIN_WRITE_MESSAGE } from "@/shared/api/http";
import {
  useStatusToggleConfirmation,
  type StatusToggleItem,
  type UseStatusToggleConfirmationOptions,
} from "@/shared/hooks/use-status-toggle-confirmation";
import { createTestQueryClient } from "@/shared/test/render";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  }),
}));

const activeCategory: StatusToggleItem = {
  id: "cat-1",
  name: "Suplementos",
  active: true,
};

type HookProps = Partial<UseStatusToggleConfirmationOptions>;

function renderConfirmation(initialProps: HookProps = {}) {
  const queryClient = createTestQueryClient();
  const onOpenChange = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const view = renderHook(
    (props: HookProps) =>
      useStatusToggleConfirmation({
        open: true,
        onOpenChange,
        item: activeCategory,
        entity: { noun: "categoría", gender: "feminine" },
        successDescriptions: { deactivate: "Ya no se vende.", activate: "Se vende." },
        queryKey: ["categories"],
        getCurrentStatus: vi.fn().mockResolvedValue(true),
        toggleStatus: vi.fn().mockResolvedValue({}),
        errorFallback: "Fallback",
        ...props,
      }),
    { wrapper, initialProps },
  );
  return { ...view, onOpenChange };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useStatusToggleConfirmation", () => {
  it("derives the copy from the shown item", () => {
    const { result } = renderConfirmation();

    expect(result.current.shownItem).toEqual(activeCategory);
    expect(result.current.isDeactivating).toBe(true);
    expect(result.current.copy.title).toBe("Desactivar categoría");
    expect(result.current.pending).toBe(false);
    expect(result.current.errorMessage).toBeUndefined();
  });

  it("keeps the last item when the page clears it", () => {
    const { result, rerender } = renderConfirmation();

    rerender({ item: null });

    expect(result.current.shownItem).toEqual(activeCategory);
    expect(result.current.isDeactivating).toBe(true);
  });

  it("toggles, shows the success toast and closes", async () => {
    const toggleStatus = vi.fn().mockResolvedValue({});
    const { result, onOpenChange } = renderConfirmation({ toggleStatus });

    act(() => result.current.confirm());

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(toggleStatus).toHaveBeenCalledWith("cat-1");
    expect(toast.success).toHaveBeenCalledWith("Categoría desactivada", {
      description: "Ya no se vende.",
    });
  });

  it("does not send anything when the item was already in the target state", async () => {
    const toggleStatus = vi.fn();
    const { result, onOpenChange } = renderConfirmation({
      toggleStatus,
      getCurrentStatus: vi.fn().mockResolvedValue(false),
    });

    act(() => result.current.confirm());

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(toggleStatus).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith(
      "Esta categoría ya estaba desactivada",
      { description: "No se hizo ningún cambio y la lista se actualizó." },
    );
  });

  it("warns when the item no longer exists", async () => {
    const { result, onOpenChange } = renderConfirmation({
      getCurrentStatus: vi.fn().mockResolvedValue(null),
    });

    act(() => result.current.confirm());

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(toast.warning).toHaveBeenCalledWith("Esta categoría ya no existe", {
      description: "No se hizo ningún cambio y la lista se actualizó.",
    });
  });

  it("translates the error, stays open and clears it on close", async () => {
    const failure = new Error("boom");
    const getErrorMessage = vi.fn().mockReturnValue("Traducido");
    const { result, rerender, onOpenChange } = renderConfirmation({
      toggleStatus: vi.fn().mockRejectedValue(failure),
      getErrorMessage,
    });

    act(() => result.current.confirm());

    await waitFor(() => expect(result.current.errorMessage).toBe("Traducido"));
    expect(getErrorMessage).toHaveBeenCalledWith(failure, "Fallback");
    expect(onOpenChange).not.toHaveBeenCalled();

    rerender({ open: false, getErrorMessage });
    await waitFor(() => expect(result.current.errorMessage).toBeUndefined());
  });

  it("hides the error when the session expired", async () => {
    const { result } = renderConfirmation({
      toggleStatus: vi.fn().mockRejectedValue(new SessionExpiredError()),
    });

    act(() => result.current.confirm());

    await waitFor(() => expect(result.current.pending).toBe(false));
    expect(result.current.errorMessage).toBeUndefined();
  });

  it("shows the uncertain-write message after a write timeout", async () => {
    const config = {
      method: "post",
      url: "/categories/cat-1/change-status",
      headers: new AxiosHeaders(),
    };
    const { result } = renderConfirmation({
      toggleStatus: vi
        .fn()
        .mockRejectedValue(new AxiosError("timeout", "ECONNABORTED", config)),
    });

    act(() => result.current.confirm());

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(UNCERTAIN_WRITE_MESSAGE),
    );
  });

  it("ignores a second confirmation while one is in flight", async () => {
    const getCurrentStatus = vi.fn().mockResolvedValue(true);
    const { result, onOpenChange } = renderConfirmation({ getCurrentStatus });

    act(() => {
      result.current.confirm();
      result.current.confirm();
    });

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(getCurrentStatus).toHaveBeenCalledTimes(1);
  });
});
