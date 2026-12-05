import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useRestoreFocus } from "./use-restore-focus";

function addButton(label: string) {
  const button = document.createElement("button");
  button.textContent = label;
  document.body.appendChild(button);
  return button;
}

function closeEvent() {
  return new Event("focusOutside", { cancelable: true });
}

describe("useRestoreFocus", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("devuelve el foco al disparador recordado y anula el foco por defecto", () => {
    const trigger = addButton("Editar Suplementos");
    const { result } = renderHook(() => useRestoreFocus());

    result.current.remember(trigger);
    const event = closeEvent();
    result.current.restore(event);

    expect(trigger).toHaveFocus();
    expect(event.defaultPrevented).toBe(true);
  });

  it("sin argumento recuerda el elemento que tiene el foco", () => {
    const trigger = addButton("Nueva categoría");
    trigger.focus();
    const { result } = renderHook(() => useRestoreFocus());

    result.current.remember();
    trigger.blur();
    result.current.restore(closeEvent());

    expect(trigger).toHaveFocus();
  });

  it("si el disparador ya no existe, usa el destino de reserva", () => {
    const trigger = addButton("Acciones de Suplementos");
    const fallback = addButton("Nueva categoría");
    const { result } = renderHook(() =>
      useRestoreFocus({ fallback: { current: fallback } }),
    );

    result.current.remember(trigger);
    trigger.remove();
    result.current.restore(closeEvent());

    expect(fallback).toHaveFocus();
  });

  it("si el disparador está deshabilitado, usa el destino de reserva", () => {
    const trigger = addButton("Acciones");
    const fallback = addButton("Nueva categoría");
    const { result } = renderHook(() => useRestoreFocus({ fallback }));

    result.current.remember(trigger);
    trigger.disabled = true;
    result.current.restore(closeEvent());

    expect(fallback).toHaveFocus();
  });

  it("sin disparador ni reserva, enfoca el contenido principal y nunca el body", () => {
    const main = document.createElement("main");
    main.id = "contenido-principal";
    main.tabIndex = -1;
    document.body.appendChild(main);
    const trigger = addButton("Acciones");
    const { result } = renderHook(() => useRestoreFocus());

    result.current.remember(trigger);
    trigger.remove();
    result.current.restore(closeEvent());

    expect(main).toHaveFocus();
    expect(document.body).not.toHaveFocus();
  });

  it("si el <main> no es enfocable, lo hace enfocable sin meterlo en el orden de tabulación", () => {
    const main = document.createElement("main");
    document.body.appendChild(main);
    const { result } = renderHook(() => useRestoreFocus());

    result.current.restore(closeEvent());

    expect(main).toHaveFocus();
    expect(main.tabIndex).toBe(-1);
  });

  it("acepta la reserva como función evaluada al cerrar", () => {
    const { result } = renderHook(() =>
      useRestoreFocus({
        fallback: () => document.querySelector<HTMLElement>("#reserva"),
      }),
    );
    const fallback = addButton("Reserva");
    fallback.id = "reserva";

    result.current.restore(closeEvent());

    expect(fallback).toHaveFocus();
  });
});
