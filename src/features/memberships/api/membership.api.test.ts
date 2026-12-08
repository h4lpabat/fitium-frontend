import { beforeEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: { get },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

import {
  getAllMemberships,
  getMemberships,
} from "./membership.api";
import { INCOMPLETE_MEMBERSHIPS_RESPONSE_MESSAGE } from "./membership-response";

function membership(id: string) {
  return {
    id,
    customerId: "cus-1",
    planId: "plan-1",
    saleId: "sale-1",
    startDate: "2026-12-01",
    endDate: "2027-01-01",
    status: "ACTIVE",
    isCurrent: true,
    createdAt: "2026-12-01T15:00:00.000Z",
  };
}

function envelope(payload: unknown) {
  return { data: { success: true, data: payload } };
}

function page(
  items: ReturnType<typeof membership>[],
  pageNumber: number,
  total: number,
) {
  return { items, page: pageNumber, pageSize: 100, total };
}

beforeEach(() => {
  get.mockReset();
});

describe("membership.api", () => {
  it("valida y devuelve una página de membresías", async () => {
    get.mockResolvedValue(envelope(page([membership("membership-1")], 1, 1)));

    await expect(
      getMemberships({ page: 1, pageSize: 100 }),
    ).resolves.toEqual(page([membership("membership-1")], 1, 1));

    expect(get).toHaveBeenCalledWith("/memberships", {
      params: { page: 1, pageSize: 100 },
    });
  });

  it("recorre todas las páginas de 100 en 100", async () => {
    const firstPageItems = Array.from({ length: 100 }, (_, index) =>
      membership(`membership-${index + 1}`),
    );
    const lastItem = membership("membership-101");

    get
      .mockResolvedValueOnce(envelope(page(firstPageItems, 1, 101)))
      .mockResolvedValueOnce(envelope(page([lastItem], 2, 101)));

    const memberships = await getAllMemberships();

    expect(memberships).toHaveLength(101);
    expect(get).toHaveBeenNthCalledWith(1, "/memberships", {
      params: { page: 1, pageSize: 100 },
    });
    expect(get).toHaveBeenNthCalledWith(2, "/memberships", {
      params: { page: 2, pageSize: 100 },
    });
  });

  it("drops duplicates when a sale shifts the offset pages mid-paging", async () => {
    const firstPageItems = Array.from({ length: 100 }, (_, index) =>
      membership(`membership-${index + 1}`),
    );
    // A new sale pushed the last item of page 1 onto page 2.
    const secondPageItems = [
      membership("membership-100"),
      membership("membership-101"),
    ];

    get
      .mockResolvedValueOnce(envelope(page(firstPageItems, 1, 102)))
      .mockResolvedValueOnce(envelope(page(secondPageItems, 2, 102)));

    const memberships = await getAllMemberships();
    const membershipIds = memberships.map((membership) => membership.id);

    expect(membershipIds).toHaveLength(101);
    expect(new Set(membershipIds).size).toBe(101);
    expect(membershipIds.at(-1)).toBe("membership-101");
  });

  it("conserva los filtros del backend al recorrer las páginas", async () => {
    get.mockResolvedValue(envelope(page([], 1, 0)));

    await getAllMemberships({ status: "ACTIVE" });

    expect(get).toHaveBeenCalledWith("/memberships", {
      params: { status: "ACTIVE", page: 1, pageSize: 100 },
    });
  });

  it("falla si la respuesta no cumple el contrato", async () => {
    get.mockResolvedValue(
      envelope({
        items: [{ ...membership("membership-1"), planId: undefined }],
        page: 1,
        pageSize: 100,
        total: 1,
      }),
    );

    await expect(getMemberships()).rejects.toThrow(
      INCOMPLETE_MEMBERSHIPS_RESPONSE_MESSAGE,
    );
  });
});
