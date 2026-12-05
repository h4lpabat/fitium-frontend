import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CircleDollarSign } from "lucide-react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { NumericField } from "@/shared/ui/organisms/numeric-field";
import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import { formatCurrency } from "@/shared/utils/format";

type Values = { amount: number | undefined; note: string };

function AmountForm({
  onValid = () => {},
  renderPreview,
  readOnly,
  defaultAmount,
}: {
  onValid?: (values: Values) => void;
  renderPreview?: (value: number | undefined) => React.ReactNode;
  readOnly?: boolean;
  defaultAmount?: number;
}) {
  const { control, handleSubmit, register } = useForm<Values>({
    defaultValues: { amount: defaultAmount, note: "" },
  });

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate>
      <NumericField
        control={control}
        name="amount"
        id="initial-amount"
        label="Monto inicial"
        prefix="$"
        placeholder="150.000"
        help="Efectivo con el que inicia el turno."
        readOnly={readOnly}
        rules={{
          validate: (value) => {
            if (value === undefined) return "Ingresa el monto inicial.";
            if (!Number.isSafeInteger(value))
              return "Usa pesos enteros, sin centavos.";
            return true;
          },
        }}
        renderPreview={renderPreview}
      />
      <label htmlFor="note">Nota</label>
      <input id="note" {...register("note")} />
      <button type="submit">Abrir caja</button>
    </form>
  );
}

const moneyPreview = (value: number | undefined) => (
  <ValuePreview
    value={value === undefined ? null : formatCurrency(value)}
    emptyText="Escribe el monto para ver cómo se interpretará."
  />
);

describe("NumericField", () => {
  it("asocia etiqueta, ayuda y prefijo", () => {
    render(<AmountForm />);

    const input = screen.getByLabelText("Monto inicial");
    expect(input).toHaveAttribute("id", "initial-amount");
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveAttribute("placeholder", "150.000");
    expect(input).toHaveClass("pl-7", "font-semibold");
    expect(input).toHaveAccessibleDescription(
      "Efectivo con el que inicia el turno.",
    );
  });

  it("entrega un número entero al enviar", async () => {
    const onValid = vi.fn();
    const user = userEvent.setup();
    render(<AmountForm onValid={onValid} />);

    await user.type(screen.getByLabelText("Monto inicial"), "45.000");
    await user.click(screen.getByRole("button", { name: "Abrir caja" }));

    expect(onValid).toHaveBeenCalledTimes(1);
    expect(onValid.mock.calls[0][0]).toMatchObject({ amount: 45_000 });
  });

  it("con error al enviar: foco en el campo (ref reenviado), aria-invalid y mensaje enlazado", async () => {
    const user = userEvent.setup();
    render(<AmountForm />);

    await user.click(screen.getByRole("button", { name: "Abrir caja" }));

    const input = screen.getByLabelText("Monto inicial");
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Ingresa el monto inicial.",
    );
    expect(input.getAttribute("aria-describedby")).toBe(
      "initial-amount-error initial-amount-help",
    );
  });

  it("un monto con centavos no se envía y se marca al enviar", async () => {
    const onValid = vi.fn();
    const user = userEvent.setup();
    render(<AmountForm onValid={onValid} />);

    await user.type(screen.getByLabelText("Monto inicial"), "4500,50");
    await user.click(screen.getByRole("button", { name: "Abrir caja" }));

    expect(onValid).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Usa pesos enteros, sin centavos.",
    );
    expect(screen.getByLabelText("Monto inicial")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("vista previa visible mientras se teclea, enlazada al campo", async () => {
    const user = userEvent.setup();
    render(<AmountForm renderPreview={moneyPreview} />);

    const input = screen.getByLabelText("Monto inicial");
    const preview = document.getElementById("initial-amount-preview");
    expect(preview).toHaveTextContent(
      "Escribe el monto para ver cómo se interpretará.",
    );
    expect(input.getAttribute("aria-describedby")).toBe(
      "initial-amount-help initial-amount-preview",
    );

    await user.type(input, "45000");

    expect(preview).toHaveTextContent(/Se guardará: \$\s45\.000/);
  });

  it("renderPreview recibe undefined (no NaN) con un valor inválido", async () => {
    const renderPreview = vi.fn(moneyPreview);
    const user = userEvent.setup();
    render(<AmountForm renderPreview={renderPreview} />);

    await user.type(screen.getByLabelText("Monto inicial"), "45.");

    expect(renderPreview).toHaveBeenLastCalledWith(undefined);
    expect(document.getElementById("initial-amount-preview")).not.toHaveTextContent(
      "NaN",
    );
  });

  it("anuncia la vista previa al salir del campo, no en cada pulsación", async () => {
    const user = userEvent.setup();
    render(<AmountForm renderPreview={moneyPreview} />);

    const status = screen.getByRole("status");
    expect(status).toHaveClass("sr-only");
    expect(status).toBeEmptyDOMElement();

    await user.type(screen.getByLabelText("Monto inicial"), "45000");
    expect(status).toBeEmptyDOMElement();

    await user.tab();
    expect(status).toHaveTextContent(/Se guardará: \$\s45\.000/);
  });

  it("no anuncia al salir si no se cambió el valor", async () => {
    const user = userEvent.setup();
    render(<AmountForm renderPreview={moneyPreview} defaultAmount={10_000} />);

    await user.click(screen.getByLabelText("Monto inicial"));
    await user.tab();

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("sin renderPreview no hay vista previa ni región de anuncio", () => {
    render(<AmountForm />);

    expect(document.getElementById("initial-amount-preview")).toBeNull();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("readOnly se pasa al control", () => {
    render(<AmountForm readOnly />);

    expect(screen.getByLabelText("Monto inicial")).toHaveAttribute("readonly");
  });

  it("admite icono en lugar de prefijo", () => {
    function IconForm() {
      const { control } = useForm<{ price: number | undefined }>();
      return (
        <NumericField
          control={control}
          name="price"
          id="product-price"
          label="Precio"
          icon={CircleDollarSign}
        />
      );
    }
    render(<IconForm />);

    expect(screen.getByLabelText("Precio")).toHaveClass("pl-9");
  });
});

describe("NumericField: revalidación tras un envío fallido (I2)", () => {
  it("al teclear '45.000' tras un envío vacío no aparece ningún alert intermedio", async () => {
    const user = userEvent.setup();
    render(<AmountForm />);

    await user.click(screen.getByRole("button", { name: "Abrir caja" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Ingresa el monto inicial.",
    );

    const input = screen.getByLabelText("Monto inicial");
    const seen: string[] = [];
    const observer = new MutationObserver(() => {
      document
        .querySelectorAll('[role="alert"]')
        .forEach((node) => seen.push(`${(input as HTMLInputElement).value}|${node.textContent}`));
    });
    observer.observe(document.body, { childList: true, subtree: true });

    await user.type(input, "45.000");
    observer.disconnect();

    expect(seen).toEqual([]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("mientras se escribe '45.' no se muestra el error, pero sí al salir del campo", async () => {
    const user = userEvent.setup();
    render(<AmountForm />);

    await user.click(screen.getByRole("button", { name: "Abrir caja" }));
    const input = screen.getByLabelText("Monto inicial");
    await user.type(input, "45.");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.tab();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Usa pesos enteros, sin centavos.",
    );
  });

  it("un envío con un valor a medias sí muestra el error aunque el campo tenga foco", async () => {
    const user = userEvent.setup();
    render(<AmountForm />);

    const input = screen.getByLabelText("Monto inicial");
    await user.type(input, "45.");
    await user.click(screen.getByRole("button", { name: "Abrir caja" }));

    expect(input).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Usa pesos enteros, sin centavos.",
    );
  });
});

describe("NumericField: error de reglas sin mensaje (M5)", () => {
  it("rules.required sin mensaje marca aria-invalid", async () => {
    function RequiredForm() {
      const { control, handleSubmit } = useForm<{ amount: number | undefined }>();
      return (
        <form onSubmit={handleSubmit(() => {})} noValidate>
          <NumericField
            control={control}
            name="amount"
            id="req"
            label="Monto"
            rules={{ required: true }}
          />
          <button type="submit">Enviar</button>
        </form>
      );
    }
    const user = userEvent.setup();
    render(<RequiredForm />);

    await user.click(screen.getByRole("button", { name: "Enviar" }));

    expect(screen.getByLabelText("Monto")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});
