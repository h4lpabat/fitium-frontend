import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LockKeyhole } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { PasswordField } from "@/shared/ui/organisms/password-field";

type Values = { password: string };

function LoginForm({
  onValid = () => {},
  readOnly,
}: {
  onValid?: (values: Values) => void;
  readOnly?: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ defaultValues: { password: "" } });

  return (
    <form onSubmit={handleSubmit(onValid)} noValidate>
      <PasswordField
        id="login-password"
        label="Contraseña"
        icon={LockKeyhole}
        autoComplete="current-password"
        placeholder="Tu contraseña"
        readOnly={readOnly}
        error={errors.password?.message}
        {...register("password", { required: "Ingresa tu contraseña." })}
      />
      <button type="submit">Ingresar</button>
    </form>
  );
}

describe("PasswordField", () => {
  it("es un campo de contraseña etiquetado", () => {
    render(<LoginForm />);

    const input = screen.getByLabelText("Contraseña");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("id", "login-password");
    expect(input).toHaveAttribute("autocomplete", "current-password");
    expect(input).toHaveClass("pl-9", "pr-10");
  });

  it("botón mostrar/ocultar: etiqueta fija + aria-pressed (sin doble estado)", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const toggle = screen.getByRole("button", { name: "Mostrar contraseña" });
    expect(toggle).toHaveAttribute("type", "button");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAttribute("aria-controls", "login-password");

    await user.click(toggle);

    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Mostrar contraseña" }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(toggle);
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("el botón no envía el formulario", async () => {
    const onValid = vi.fn();
    const user = userEvent.setup();
    render(<LoginForm onValid={onValid} />);

    await user.type(screen.getByLabelText("Contraseña"), "secreta");
    await user.click(screen.getByRole("button", { name: "Mostrar contraseña" }));

    expect(onValid).not.toHaveBeenCalled();
  });

  it("funciona con register: envía el valor y muestra el error enlazado", async () => {
    const onValid = vi.fn();
    const user = userEvent.setup();
    render(<LoginForm onValid={onValid} />);

    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    const input = screen.getByLabelText("Contraseña");
    expect(onValid).not.toHaveBeenCalled();
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Ingresa tu contraseña.");

    await user.type(input, "secreta");
    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(onValid).toHaveBeenCalledTimes(1);
    expect(onValid.mock.calls[0][0]).toEqual({ password: "secreta" });
  });

  it("deshabilita el botón mientras el campo es de solo lectura (envío en curso)", () => {
    render(<LoginForm readOnly />);

    expect(
      screen.getByRole("button", { name: "Mostrar contraseña" }),
    ).toBeDisabled();
  });

  it("modo controlado: visible + onVisibleChange", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [visible, setVisible] = React.useState(true);
      return (
        <>
          <PasswordField
            id="new-password"
            label="Nueva contraseña"
            visible={visible}
            onVisibleChange={setVisible}
          />
          <PasswordField
            id="confirm-password"
            label="Confirmar contraseña"
            visible={visible}
            onVisibleChange={setVisible}
          />
        </>
      );
    }
    render(<Controlled />);

    expect(screen.getByLabelText("Nueva contraseña")).toHaveAttribute(
      "type",
      "text",
    );

    await user.click(
      screen.getAllByRole("button", { name: "Mostrar contraseña" })[1],
    );

    expect(screen.getByLabelText("Nueva contraseña")).toHaveAttribute(
      "type",
      "password",
    );
    expect(screen.getByLabelText("Confirmar contraseña")).toHaveAttribute(
      "type",
      "password",
    );
  });

  it("admite una etiqueta propia para el botón", () => {
    render(
      <PasswordField
        id="current"
        label="Contraseña actual"
        toggleLabel="Mostrar contraseña actual"
      />,
    );

    expect(
      screen.getByRole("button", { name: "Mostrar contraseña actual" }),
    ).toBeInTheDocument();
  });
});
