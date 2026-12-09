import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCustomers } from "@/features/customers/api/customer.api";
import { getMembershipPlans } from "@/features/membership-plans/api/membership-plan.api";

import { getAllMemberships } from "../api/membership.api";
import {
  MEMBERSHIP_DIRECTORY_STALE_TIME_MILLISECONDS,
  useMembershipDirectoryQuery,
} from "./use-membership-directory-query";

vi.mock("../api/membership.api", () => ({ getAllMemberships: vi.fn() }));
vi.mock("@/features/customers/api/customer.api", () => ({
  getCustomers: vi.fn(),
}));
vi.mock("@/features/membership-plans/api/membership-plan.api", () => ({
  getMembershipPlans: vi.fn(),
}));

function createQueryClient() {
  // App defaults (no staleTime): the hook must set its own freshness.
  return new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retryDelay: 0 } },
  });
}

function renderDirectoryHook(
  queryClient: QueryClient,
  status: "ACTIVE" | undefined,
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return renderHook(() => useMembershipDirectoryQuery({ status }), {
    wrapper,
  });
}

beforeEach(() => {
  vi.mocked(getAllMemberships).mockResolvedValue([]);
  vi.mocked(getCustomers).mockResolvedValue([]);
  vi.mocked(getMembershipPlans).mockResolvedValue([]);
});

afterEach(() => {
  focusManager.setFocused(undefined);
});

describe("useMembershipDirectoryQuery", () => {
  it("asks the server only for ACTIVE memberships when requested", async () => {
    const queryClient = createQueryClient();
    const { result } = renderDirectoryHook(queryClient, "ACTIVE");

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getAllMemberships).toHaveBeenCalledTimes(1);
    expect(getAllMemberships).toHaveBeenCalledWith({ status: "ACTIVE" });
    expect(
      queryClient.getQueryData([
        "memberships",
        "directory",
        { status: "ACTIVE" },
      ]),
    ).toEqual({ memberships: [], customers: [], plans: [] });
  });

  it("sends no unknown query params when there is no status filter", async () => {
    const queryClient = createQueryClient();
    const { result } = renderDirectoryHook(queryClient, undefined);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getAllMemberships).toHaveBeenCalledWith({});
  });

  it("asks the server only for the memberships covering the queried day", async () => {
    const queryClient = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(
      () => useMembershipDirectoryQuery({ activeOn: "2026-12-01" }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getAllMemberships).toHaveBeenCalledWith({ activeOn: "2026-12-01" });
    expect(
      queryClient.getQueryData([
        "memberships",
        "directory",
        { activeOn: "2026-12-01" },
      ]),
    ).toEqual({ memberships: [], customers: [], plans: [] });
  });

  it("keeps the previous directory on screen while another server filter loads", async () => {
    const queryClient = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(
      ({ status }: { status: "ACTIVE" | undefined }) =>
        useMembershipDirectoryQuery({ status }),
      { wrapper, initialProps: { status: "ACTIVE" } },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    vi.mocked(getAllMemberships).mockReturnValue(new Promise(() => {}));

    rerender({ status: undefined });

    expect(result.current.isPending).toBe(false);
    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data).toEqual({
      memberships: [],
      customers: [],
      plans: [],
    });
  });

  it("reuses fresh data when remounted or when the window regains focus", async () => {
    const queryClient = createQueryClient();
    const firstMount = renderDirectoryHook(queryClient, "ACTIVE");

    await waitFor(() =>
      expect(firstMount.result.current.isSuccess).toBe(true),
    );
    firstMount.unmount();

    const secondMount = renderDirectoryHook(queryClient, "ACTIVE");
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });

    expect(secondMount.result.current.isSuccess).toBe(true);
    expect(secondMount.result.current.isFetching).toBe(false);
    expect(getAllMemberships).toHaveBeenCalledTimes(1);
    expect(
      MEMBERSHIP_DIRECTORY_STALE_TIME_MILLISECONDS,
    ).toBeGreaterThanOrEqual(60_000);
  });
});
