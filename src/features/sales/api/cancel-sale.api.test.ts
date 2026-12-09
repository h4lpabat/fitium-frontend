import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { post } = vi.hoisted(() => ({
  post: vi.fn(),
}));

vi.mock("@/shared/api/http", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api/http")>()),
  http: { post },
}));

import { OFFLINE_MESSAGE } from "@/shared/api/http";

import { buildCancelledSaleDetailPayload } from "../test/sale-detail-fixtures";
import {
  CANCEL_SALE_ERROR_MESSAGES,
  cancelSale,
  getCancelSaleErrorCode,
  getCancelSaleErrorMessage,
  getCancelSaleLaterSaleId,
} from "./cancel-sale.api";
import { INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE } from "./sale-response";

function buildHttpError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return new AxiosError(message, "ERR_BAD_REQUEST", undefined, null, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { success: false, statusCode: status, code, message, details },
  });
}

beforeEach(() => {
  post.mockReset();
});

describe("cancelSale", () => {
  it("posts the reason to POST /sales/:id/cancel and validates the returned sale", async () => {
    post.mockResolvedValue({
      data: { success: true, data: buildCancelledSaleDetailPayload() },
    });

    const cancelledSale = await cancelSale("sale-1", "Venta duplicada");

    expect(post).toHaveBeenCalledWith("/sales/sale-1/cancel", {
      reason: "Venta duplicada",
    });
    expect(cancelledSale.status).toBe("CANCELLED");
    expect(cancelledSale.cancellationReason).toBe(
      "Cliente pidió la devolución",
    );
  });

  it("encodes the sale id so it cannot change the path", async () => {
    post.mockResolvedValue({
      data: { success: true, data: buildCancelledSaleDetailPayload() },
    });

    await cancelSale("a/../b", "Venta duplicada");

    expect(post).toHaveBeenCalledWith("/sales/a%2F..%2Fb/cancel", {
      reason: "Venta duplicada",
    });
  });

  it("rejects a malformed response with the incomplete-data message", async () => {
    post.mockResolvedValue({
      data: { success: true, data: { id: "sale-1", status: "CANCELLED" } },
    });

    await expect(cancelSale("sale-1", "Venta duplicada")).rejects.toThrow(
      INCOMPLETE_SALE_DETAIL_RESPONSE_MESSAGE,
    );
  });
});

describe("getCancelSaleErrorCode", () => {
  it("reads the backend error code of an HTTP error", () => {
    expect(
      getCancelSaleErrorCode(
        buildHttpError(409, "SALE_CASH_REGISTER_CLOSED", "La caja..."),
      ),
    ).toBe("SALE_CASH_REGISTER_CLOSED");
  });

  it("is null for errors without a backend code", () => {
    expect(getCancelSaleErrorCode(new Error("boom"))).toBeNull();
  });
});

describe("getCancelSaleLaterSaleId", () => {
  function buildLaterMembershipError(details: unknown) {
    return buildHttpError(409, "SALE_HAS_LATER_MEMBERSHIP", "...", details);
  }

  it("reads the later sale id the backend sends in the error details", () => {
    expect(
      getCancelSaleLaterSaleId(
        buildLaterMembershipError({
          saleId: "sale-1",
          laterSaleId: "sale-9",
          laterMembershipId: "membership-9",
        }),
      ),
    ).toBe("sale-9");
  });

  it("is null without details, with a malformed id or for another error", () => {
    expect(getCancelSaleLaterSaleId(buildLaterMembershipError(undefined))).toBeNull();
    expect(
      getCancelSaleLaterSaleId(buildLaterMembershipError({ laterSaleId: 9 })),
    ).toBeNull();
    expect(
      getCancelSaleLaterSaleId(
        buildHttpError(409, "SALE_CASH_REGISTER_CLOSED", "..."),
      ),
    ).toBeNull();
    expect(getCancelSaleLaterSaleId(new Error("boom"))).toBeNull();
  });
});

describe("getCancelSaleErrorMessage", () => {
  it.each([
    [409, "SALE_CASH_REGISTER_CLOSED"],
    [409, "SALE_ALREADY_CANCELLED"],
    [409, "SALE_HAS_LATER_MEMBERSHIP"],
    [400, "SALE_INVALID_CANCELLATION_REASON"],
    [404, "SALE_NOT_FOUND"],
  ] as const)(
    "explains the %i %s error in plain Spanish",
    (status, code) => {
      const message = getCancelSaleErrorMessage(
        buildHttpError(status, code, "technical backend text"),
      );

      expect(message).toBe(CANCEL_SALE_ERROR_MESSAGES[code]);
      expect(message).not.toBe("technical backend text");
    },
  );

  it("says the register was closed and that nothing changed", () => {
    expect(CANCEL_SALE_ERROR_MESSAGES.SALE_CASH_REGISTER_CLOSED).toBe(
      "La caja en la que se registró esta venta ya se cerró, así que ya no se puede anular. La venta no cambió.",
    );
  });

  it("explains the later-membership refusal as the backend rule states it", () => {
    expect(CANCEL_SALE_ERROR_MESSAGES.SALE_HAS_LATER_MEMBERSHIP).toBe(
      "El cliente tiene la membresía de otra venta más reciente que empieza después de la de esta venta. Para no dejarlo sin acceso entre medio, anula primero esa venta y después esta.",
    );
  });

  it("keeps the backend message for any other error code", () => {
    expect(
      getCancelSaleErrorMessage(
        buildHttpError(403, "INACTIVE_ACCOUNT", "La cuenta está desactivada"),
      ),
    ).toBe("La cuenta está desactivada");
  });

  it("explains a lost connection without technical text", () => {
    const offlineError = new AxiosError("Network Error", "ERR_NETWORK");

    expect(getCancelSaleErrorMessage(offlineError)).toBe(OFFLINE_MESSAGE);
  });
});
