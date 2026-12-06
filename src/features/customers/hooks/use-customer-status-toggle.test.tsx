import { renderHook } from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCustomerStatusToggle } from "./use-customer-status-toggle";

const { getCustomerById, changeStatusCustomer } = vi.hoisted(() => ({
  getCustomerById: vi.fn(),
  changeStatusCustomer: vi.fn(),
}));

vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomerById,
  changeStatusCustomer,
  getCustomerErrorMessage: (_error: unknown, fallback: string) =>
    `translated: ${fallback}`,
}));

function httpError(status: number) {
  const config = {
    method: "get",
    url: "/customers/cus-1",
    headers: new AxiosHeaders(),
  };
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, {
    status,
    statusText: "",
    headers: {},
    config,
    data: {},
  });
}

describe("useCustomerStatusToggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("targets the customers list query", () => {
    const { result } = renderHook(() => useCustomerStatusToggle());

    expect(result.current.queryKey).toEqual(["customers"]);
  });

  it("reads the current status from the server", async () => {
    getCustomerById.mockResolvedValue({
      id: "cus-1",
      firstName: "Lucía",
      lastName: "Fernández",
      email: null,
      phone: null,
      status: false,
    });
    const { result } = renderHook(() => useCustomerStatusToggle());

    await expect(result.current.getCurrentStatus("cus-1")).resolves.toBe(false);
    expect(getCustomerById).toHaveBeenCalledWith("cus-1");
  });

  it("reports a deleted customer as null", async () => {
    getCustomerById.mockRejectedValue(httpError(404));
    const { result } = renderHook(() => useCustomerStatusToggle());

    await expect(result.current.getCurrentStatus("cus-1")).resolves.toBeNull();
  });

  it("propagates any other read error", async () => {
    const serverError = httpError(500);
    getCustomerById.mockRejectedValue(serverError);
    const { result } = renderHook(() => useCustomerStatusToggle());

    await expect(result.current.getCurrentStatus("cus-1")).rejects.toBe(
      serverError,
    );
  });

  it("sends the opposite of the status just read as the target state", async () => {
    getCustomerById.mockResolvedValue({
      id: "cus-1",
      firstName: "Lucía",
      lastName: "Fernández",
      email: null,
      phone: null,
      status: true,
    });
    changeStatusCustomer.mockResolvedValue({});
    const { result } = renderHook(() => useCustomerStatusToggle());

    await result.current.getCurrentStatus("cus-1");
    await result.current.toggleStatus("cus-1");

    expect(changeStatusCustomer).toHaveBeenCalledWith("cus-1", false);
  });

  it("asks to activate an inactive customer", async () => {
    getCustomerById.mockResolvedValue({
      id: "cus-2",
      firstName: "Carlos",
      lastName: "Ramírez",
      email: null,
      phone: null,
      status: false,
    });
    changeStatusCustomer.mockResolvedValue({});
    const { result } = renderHook(() => useCustomerStatusToggle());

    await result.current.getCurrentStatus("cus-2");
    await result.current.toggleStatus("cus-2");

    expect(changeStatusCustomer).toHaveBeenCalledWith("cus-2", true);
  });

  it("never sends a change without a fresh read of the current status", async () => {
    getCustomerById.mockResolvedValue({
      id: "cus-1",
      firstName: "Lucía",
      lastName: "Fernández",
      email: null,
      phone: null,
      status: true,
    });
    changeStatusCustomer.mockResolvedValue({});
    const { result } = renderHook(() => useCustomerStatusToggle());

    await expect(result.current.toggleStatus("cus-3")).rejects.toThrow();

    await result.current.getCurrentStatus("cus-1");
    await result.current.toggleStatus("cus-1");
    // The read is used once: a second send needs a new read.
    await expect(result.current.toggleStatus("cus-1")).rejects.toThrow();
    expect(changeStatusCustomer).toHaveBeenCalledTimes(1);
  });

  it("translates errors with the customers translator", () => {
    const { result } = renderHook(() => useCustomerStatusToggle());

    expect(result.current.getErrorMessage(new Error("boom"), "fallback")).toBe(
      "translated: fallback",
    );
  });

  it("returns the same options on every render", () => {
    const { result, rerender } = renderHook(() => useCustomerStatusToggle());
    const firstOptions = result.current;

    rerender();

    expect(result.current).toBe(firstOptions);
  });
});
