import { describe, expect, it } from "vitest";

import { getStatusToggleCopy } from "@/shared/utils/status-toggle-copy";

describe("getStatusToggleCopy", () => {
  it("builds the feminine deactivation copy", () => {
    expect(
      getStatusToggleCopy({ noun: "categoría", gender: "feminine" }, true),
    ).toEqual({
      title: "Desactivar categoría",
      actionLabel: "Desactivar",
      questionStart: "¿Seguro que deseas desactivar la categoría",
      toggled: "Categoría desactivada",
      alreadyInTarget: "Esta categoría ya estaba desactivada",
      notFound: "Esta categoría ya no existe",
    });
  });

  it("builds the feminine activation copy", () => {
    expect(
      getStatusToggleCopy({ noun: "categoría", gender: "feminine" }, false),
    ).toEqual({
      title: "Activar categoría",
      actionLabel: "Activar",
      questionStart: "¿Seguro que deseas activar la categoría",
      toggled: "Categoría activada",
      alreadyInTarget: "Esta categoría ya estaba activa",
      notFound: "Esta categoría ya no existe",
    });
  });

  it("builds the masculine deactivation copy", () => {
    expect(
      getStatusToggleCopy({ noun: "producto", gender: "masculine" }, true),
    ).toEqual({
      title: "Desactivar producto",
      actionLabel: "Desactivar",
      questionStart: "¿Seguro que deseas desactivar el producto",
      toggled: "Producto desactivado",
      alreadyInTarget: "Este producto ya estaba desactivado",
      notFound: "Este producto ya no existe",
    });
  });

  it("builds the masculine activation copy", () => {
    expect(
      getStatusToggleCopy({ noun: "plan", gender: "masculine" }, false),
    ).toEqual({
      title: "Activar plan",
      actionLabel: "Activar",
      questionStart: "¿Seguro que deseas activar el plan",
      toggled: "Plan activado",
      alreadyInTarget: "Este plan ya estaba activo",
      notFound: "Este plan ya no existe",
    });
  });
});
