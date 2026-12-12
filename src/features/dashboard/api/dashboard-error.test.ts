import { AxiosError, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";

import { OFFLINE_MESSAGE } from "@/shared/api/http";

import { getDashboardErrorMessage } from "./dashboard-error";

const FALLBACK = "No se pudo cargar esta información.";

function apiError(status: number, message: string, code = "VALIDATION_ERROR") {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    data: { success: false, statusCode: status, code, message },
  } as AxiosResponse);
}

describe("getDashboardErrorMessage", () => {
  it("explains a rejected period (range too long) and how to recover", () => {
    const message = getDashboardErrorMessage(
      apiError(400, "El rango diario no puede superar 366 días", "DASHBOARD_RANGE_TOO_LONG"),
      FALLBACK,
    );

    expect(message).toBe(
      "El servidor no aceptó el periodo elegido: El rango diario no puede superar 366 días. Elige un periodo más corto o revisa la fecha y hora del equipo.",
    );
  });

  it("explains a date outside the allowed years", () => {
    expect(
      getDashboardErrorMessage(
        apiError(400, "Las fechas deben estar entre los años 2000 y 2100"),
        FALLBACK,
      ),
    ).toMatch(/^El servidor no aceptó el periodo elegido: Las fechas deben estar entre los años 2000 y 2100\./);
  });

  it("keeps the regular messages for other failures", () => {
    expect(getDashboardErrorMessage(apiError(500, "Error interno"), FALLBACK)).toBe(
      "Error interno",
    );
    expect(
      getDashboardErrorMessage(new AxiosError("Network Error", "ERR_NETWORK"), FALLBACK),
    ).toBe(OFFLINE_MESSAGE);
    expect(getDashboardErrorMessage(undefined, FALLBACK)).toBe(FALLBACK);
  });
});
