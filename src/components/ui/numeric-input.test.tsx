import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NumericInput } from "@/components/ui/numeric-input";

function Harness({
  initialValue,
  onValue,
}: {
  initialValue?: number;
  onValue: (value: number | undefined) => void;
}) {
  const [value, setValue] = React.useState<number | undefined>(initialValue);

  return (
    <>
      <label htmlFor="amount">Monto</label>
      <NumericInput
        id="amount"
        value={value}
        onValueChange={(next) => {
          setValue(next);
          onValue(next);
        }}
      />
      <button type="button">Otro</button>
    </>
  );
}

function setup(initialValue?: number) {
  const onValue = vi.fn<(value: number | undefined) => void>();
  const user = userEvent.setup();
  render(<Harness initialValue={initialValue} onValue={onValue} />);
  const input = screen.getByLabelText("Monto") as HTMLInputElement;
  const lastValue = () => onValue.mock.calls.at(-1)?.[0];

  return { user, input, onValue, lastValue };
}

describe("NumericInput", () => {
  describe("separadores de miles (COP)", () => {
    it.each([
      ["45.000", 45_000],
      ["1.500.000", 1_500_000],
      ["45,000", 45_000],
      ["1,500,000", 1_500_000],
      ["45000", 45_000],
    ])("al teclear %s entrega %d", async (text, expected) => {
      const { user, input, lastValue } = setup();

      await user.type(input, text);

      expect(lastValue()).toBe(expected);
    });

    it("al pegar 1.500.000 entrega 1500000", async () => {
      const { user, input, lastValue } = setup();

      await user.click(input);
      await user.paste("1.500.000");

      expect(lastValue()).toBe(1_500_000);
    });
  });

  describe("centavos: nunca multiplica el importe", () => {
    it.each([
      ["4500,50", 450_050],
      ["1500.5", 15_005],
      ["150.000,50", 15_000_050],
      ["45.000,5", 450_005],
    ])(
      "al pegar %s no entrega %d ni un entero que pase como válido",
      async (text, wrong) => {
        const { user, input, lastValue } = setup();

        await user.click(input);
        await user.paste(text);

        const value = lastValue();
        expect(value).not.toBe(wrong);
        expect(Number.isInteger(value)).toBe(false);
      },
    );

    it.each([
      ["4500,50"],
      ["1500.5"],
      ["150.000,50"],
      ["45.00"],
      ["45.0"],
      ["1.500.00"],
      ["4500,00"],
      ["150.000,00"],
      ["1.500,000"],
      ["1500.000"],
    ])(
      "al teclear %s entrega NaN (inválido), nunca un entero adivinado ni un decimal",
      async (text) => {
        const { user, input, lastValue } = setup();

        await user.type(input, text);

        expect(lastValue()).toBeNaN();
        expect(input).toHaveAttribute("aria-invalid", "true");
      },
    );

    it.each([["45.00"], ["1.500.00"], ["4500,00"]])(
      "al pegar %s entrega NaN y no un entero válido",
      async (text) => {
        const { user, input, lastValue } = setup();

        await user.click(input);
        await user.paste(text);

        expect(lastValue()).toBeNaN();
      },
    );

    it("marca el campo como inválido mientras tenga centavos", async () => {
      const { user, input } = setup();

      await user.type(input, "4500,50");

      expect(input).toHaveAttribute("aria-invalid", "true");
    });

    it("conserva el texto con centavos visible al salir del campo (no lo trunca en silencio)", async () => {
      const { user, input } = setup();

      await user.type(input, "4500,50");
      await user.click(screen.getByRole("button", { name: "Otro" }));

      expect(input.value).not.toBe("4.500");
      expect(input.value).toMatch(/4\.?500,5/);
    });

    it("una agrupación ambigua (1.500,000) no se convierte en un entero válido", async () => {
      const { user, input, lastValue } = setup();

      await user.click(input);
      await user.paste("1.500,000");

      expect(Number.isInteger(lastValue())).toBe(false);
    });
  });

  describe("números demasiado grandes", () => {
    it("entrega NaN (inválido) en vez de undefined (vacío)", async () => {
      const { user, input, lastValue } = setup();

      await user.click(input);
      await user.paste("100000000000000000000");

      expect(lastValue()).toBeNaN();
      expect(input).toHaveAttribute("aria-invalid", "true");
    });

    it("conserva el texto al salir del campo (no se ve vacío)", async () => {
      const { user, input } = setup();

      await user.click(input);
      await user.paste("100000000000000000000");
      await user.click(screen.getByRole("button", { name: "Otro" }));

      expect(input.value).toBe("100000000000000000000");
    });
  });

  describe("otros casos", () => {
    it("vacío entrega undefined", async () => {
      const { user, input, lastValue } = setup(45_000);

      await user.clear(input);

      expect(lastValue()).toBeUndefined();
    });

    it("ignora letras y símbolos", async () => {
      const { user, input, lastValue } = setup();

      await user.type(input, "4a5b.0c0d0");

      expect(lastValue()).toBe(45_000);
    });

    it("ignora el signo negativo (solo enteros >= 0)", async () => {
      const { user, input, lastValue } = setup();

      await user.type(input, "-500");

      expect(lastValue()).toBe(500);
    });

    it.each([["45."], ["4500,"], ["0.500"], ["00.000"], ["000.000"]])(
      "al teclear %s entrega NaN (separador final o miles con cero a la izquierda)",
      async (text) => {
        const { user, input, lastValue } = setup();

        await user.type(input, text);

        expect(lastValue()).toBeNaN();
        expect(input).toHaveAttribute("aria-invalid", "true");
      },
    );

    it.each([
      ["0", 0],
      ["1.000", 1000],
      ["100", 100],
      ["$ 1.500", 1500],
      ["12.345.678", 12_345_678],
    ])("al teclear %s sigue siendo válido (%d)", async (text, expected) => {
      const { user, input, lastValue } = setup();

      await user.type(input, text);

      expect(lastValue()).toBe(expected);
    });

    it("muestra el valor con separadores de miles fuera de foco", async () => {
      const { user, input } = setup();

      await user.type(input, "1500000");
      await user.click(screen.getByRole("button", { name: "Otro" }));

      expect(input.value).toBe("1.500.000");
    });

    it("mantiene inputMode numeric y reenvía el ref", () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<NumericInput ref={ref} value={1000} onValueChange={() => {}} />);

      expect(ref.current).toBeInstanceOf(HTMLInputElement);
      expect(ref.current).toHaveAttribute("inputmode", "numeric");
    });
  });
});
