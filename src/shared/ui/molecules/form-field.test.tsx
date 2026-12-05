import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tag } from "lucide-react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { FormField } from "@/shared/ui/molecules/form-field";
import { ValuePreview } from "@/shared/ui/atoms/value-preview";
import { Input } from "@/shared/ui/atoms/input";

type Values = { name: string };

function NameForm({
  onValid = () => {},
  help,
  icon,
}: {
  onValid?: (values: Values) => void;
  help?: React.ReactNode;
  icon?: typeof Tag;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ defaultValues: { name: "" } });

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate>
      <FormField
        id="category-name"
        label="Nombre"
        help={help}
        icon={icon}
        error={errors.name?.message}
      >
        {(control) => (
          <Input
            {...control}
            placeholder="Suplementos"
            {...register("name", { required: "El nombre es obligatorio" })}
          />
        )}
      </FormField>
      <button type="submit">Guardar</button>
    </form>
  );
}

describe("FormField", () => {
  it("asocia la etiqueta al control (htmlFor + id)", () => {
    render(<NameForm />);

    const input = screen.getByLabelText("Nombre");
    expect(input).toHaveAttribute("id", "category-name");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("la ayuda se enlaza con aria-describedby", () => {
    render(<NameForm help="Visible en el catálogo." />);

    const input = screen.getByLabelText("Nombre");
    expect(input).toHaveAttribute("aria-describedby", "category-name-help");
    expect(input).toHaveAccessibleDescription("Visible en el catálogo.");
  });

  it("al enviar con error: aria-invalid, mensaje enlazado y foco en el campo", async () => {
    const onValid = vi.fn();
    const user = userEvent.setup();
    render(<NameForm onValid={onValid} help="Visible en el catálogo." />);

    await user.click(screen.getByRole("button", { name: "Guardar" }));

    const input = screen.getByLabelText("Nombre");
    expect(onValid).not.toHaveBeenCalled();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute(
      "aria-describedby",
      "category-name-error category-name-help",
    );
    expect(screen.getByRole("alert")).toHaveAttribute(
      "id",
      "category-name-error",
    );
    expect(input).toHaveAccessibleDescription(
      "El nombre es obligatorio Visible en el catálogo.",
    );
    expect(input).toHaveFocus();
  });

  it("al corregir el error se retiran aria-invalid y el mensaje", async () => {
    const user = userEvent.setup();
    render(<NameForm />);

    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await user.type(screen.getByLabelText("Nombre"), "Bebidas");

    const input = screen.getByLabelText("Nombre");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("con icono: el icono es decorativo y el control recibe pl-9", () => {
    render(<NameForm icon={Tag} />);

    const input = screen.getByLabelText("Nombre");
    expect(input).toHaveClass("pl-9");
    const svg = input.parentElement?.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("pointer-events-none", "absolute", "left-3");
  });

  it('con prefix "$": prefijo decorativo y el control recibe pl-7 font-semibold', () => {
    render(
      <FormField id="amount" label="Monto" prefix="$">
        {(control) => <Input {...control} />}
      </FormField>,
    );

    const input = screen.getByLabelText("Monto");
    expect(input).toHaveClass("pl-7", "font-semibold");
    expect(screen.getByText("$")).toHaveAttribute("aria-hidden", "true");
    expect(input).not.toHaveAccessibleDescription();
  });

  it("enlaza la vista previa y los ids extra en aria-describedby", () => {
    render(
      <>
        <p id="adjustment-unchanged">El ajuste no cambia el stock.</p>
        <FormField
          id="stock"
          label="Stock"
          help="Unidades contadas."
          preview={<ValuePreview value="12 unidades" />}
          describedBy="adjustment-unchanged"
        >
          {(control) => <Input {...control} />}
        </FormField>
      </>,
    );

    const input = screen.getByLabelText("Stock");
    expect(input).toHaveAttribute(
      "aria-describedby",
      "stock-help stock-preview adjustment-unchanged",
    );
    expect(document.getElementById("stock-preview")).toHaveTextContent(
      "Se guardará: 12 unidades",
    );
  });

  it("aplica el espaciado estándar del campo (space-y-2)", () => {
    const { container } = render(
      <FormField id="x" label="X" className="sm:col-span-2">
        {(control) => <Input {...control} />}
      </FormField>,
    );

    expect(container.firstElementChild).toHaveClass("space-y-2", "sm:col-span-2");
  });

  it("trailing: hueco a la derecha (pr-10) para un botón dentro del control", () => {
    render(
      <FormField
        id="secret"
        label="Clave"
        trailing={<button type="button">Ver</button>}
      >
        {(control) => <Input {...control} />}
      </FormField>,
    );

    expect(screen.getByLabelText("Clave")).toHaveClass("pr-10");
    expect(screen.getByRole("button", { name: "Ver" })).toBeInTheDocument();
  });
});

describe("FormField: error sin mensaje y ayuda vacía (M5, M6)", () => {
  function Bare(props: Partial<React.ComponentProps<typeof FormField>>) {
    return (
      <FormField id="x" label="Campo" {...props}>
        {(control) => <Input {...control} />}
      </FormField>
    );
  }

  it("invalid sin mensaje marca aria-invalid pero no referencia un error inexistente", () => {
    render(<Bare invalid />);

    const input = screen.getByLabelText("Campo");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("error con mensaje sigue marcando y referenciando", () => {
    render(<Bare error="Mal" />);

    const input = screen.getByLabelText("Campo");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "x-error");
  });

  it.each([false, "", null])("help=%j no renderiza ni referencia ayuda", (help) => {
    const { container } = render(<Bare help={help} />);

    expect(container.querySelector("#x-help")).toBeNull();
    expect(screen.getByLabelText("Campo")).not.toHaveAttribute(
      "aria-describedby",
    );
  });
});
