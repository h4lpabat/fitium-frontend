import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import * as React from "react";

import { FormField } from "@/shared/ui/molecules/form-field";
import { Button } from "@/shared/ui/atoms/button";
import { Input } from "@/shared/ui/atoms/input";
import { cn } from "@/shared/utils/utils";

type PasswordFieldProps = Omit<
  React.ComponentProps<"input">,
  "type" | "id" | "className" | "prefix"
> & {
  id: string;
  label: React.ReactNode;
  error?: string;
  help?: React.ReactNode;
  icon?: LucideIcon;
  /** Ids extra para `aria-describedby`. */
  describedBy?: string | string[];
  /** Modo controlado (p. ej. un mismo estado para "nueva" y "confirmar"). */
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  /** Etiqueta fija del botón. Por defecto "Mostrar contraseña". */
  toggleLabel?: string;
  /** Por defecto el botón se deshabilita si el campo es `disabled` o `readOnly`. */
  toggleDisabled?: boolean;
  className?: string;
  inputClassName?: string;
};

/**
 * Campo de contraseña con botón mostrar/ocultar. Acepta `{...register("x")}`.
 *
 * El botón lleva una etiqueta FIJA + `aria-pressed` (se anuncia "Mostrar
 * contraseña, botón de alternancia, pulsado/no pulsado"). Cambiar la etiqueta
 * y además usar `aria-pressed` anunciaba un doble estado contradictorio.
 */
function PasswordField({
  id,
  label,
  error,
  help,
  icon,
  describedBy,
  visible: visibleProp,
  defaultVisible = false,
  onVisibleChange,
  toggleLabel = "Mostrar contraseña",
  toggleDisabled,
  className,
  inputClassName,
  disabled,
  readOnly,
  ...inputProps
}: PasswordFieldProps) {
  const [uncontrolledVisible, setUncontrolledVisible] =
    React.useState(defaultVisible);
  const visible = visibleProp ?? uncontrolledVisible;

  function toggle() {
    const next = !visible;
    if (visibleProp === undefined) {
      setUncontrolledVisible(next);
    }
    onVisibleChange?.(next);
  }

  return (
    <FormField
      id={id}
      label={label}
      error={error}
      help={help}
      icon={icon}
      describedBy={describedBy}
      className={className}
      trailing={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:bg-transparent"
          aria-label={toggleLabel}
          aria-pressed={visible}
          aria-controls={id}
          disabled={toggleDisabled ?? Boolean(disabled || readOnly)}
          onClick={toggle}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      }
    >
      {(a11y) => (
        <Input
          {...inputProps}
          {...a11y}
          type={visible ? "text" : "password"}
          disabled={disabled}
          readOnly={readOnly}
          className={cn(a11y.className, inputClassName)}
        />
      )}
    </FormField>
  );
}

export { PasswordField };
export type { PasswordFieldProps };
