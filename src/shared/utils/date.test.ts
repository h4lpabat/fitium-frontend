import { describe, expect, it } from "vitest";

import { parseCashRegisterDate } from "@/features/cash-register/utils/cash-register";
import { parseApiDate } from "@/shared/utils/date";
import { parseInventoryMovementDate } from "@/features/inventory/utils/inventory";

describe("parseApiDate", () => {
  it.each([undefined, null, "", "no-es-fecha", "2026-13-45"])(
    "devuelve null para %j",
    (value) => {
      expect(parseApiDate(value)).toBeNull();
    },
  );

  it("parsea ISO con zona horaria", () => {
    expect(parseApiDate("2026-11-21T15:30:00.000Z")?.toISOString()).toBe(
      "2026-11-21T15:30:00.000Z",
    );
  });
});

describe("parseApiDate: fechas sin hora o sin zona (M11)", () => {
  it("una fecha sin hora es el día calendario local, no medianoche UTC", () => {
    const date = parseApiDate("2026-11-21");

    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(10);
    expect(date?.getDate()).toBe(21);
    expect(date?.getHours()).toBe(0);
  });

  it("una fecha sin hora inexistente es inválida (sin rodar al mes siguiente)", () => {
    expect(parseApiDate("2026-02-31")).toBeNull();
  });

  it("fecha y hora sin zona se interpretan como hora local", () => {
    const date = parseApiDate("2026-11-21T10:15:00");

    expect(date?.getDate()).toBe(21);
    expect(date?.getHours()).toBe(10);
    expect(date?.getMinutes()).toBe(15);
  });

  it.each(["1", "12", "noviembre 2026", "11/21/2026"])(
    "rechaza texto que no es ISO: %j",
    (value) => {
      expect(parseApiDate(value)).toBeNull();
    },
  );
});

describe("las funciones existentes se comportan igual que parseApiDate", () => {
  const samples = [
    undefined,
    null,
    "",
    "x",
    "2026-11-21T15:30:00.000Z",
    "2026-11-21",
  ];
  it.each(samples)("%j", (value) => {
    expect(parseCashRegisterDate(value)).toEqual(parseApiDate(value));
    expect(parseInventoryMovementDate(value)).toEqual(parseApiDate(value));
  });
});
