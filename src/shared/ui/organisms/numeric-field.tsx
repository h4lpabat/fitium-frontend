import type { LucideIcon } from "lucide-react";
import * as React from "react";
import {
  Controller,
  type Control,
  type ControllerProps,
  type FieldPathByValue,
  type FieldValues,
  useFormState,
} from "react-hook-form";

import { FormField } from "@/shared/ui/molecules/form-field";
import { NumericInput } from "@/shared/ui/molecules/numeric-input";
import { cn } from "@/shared/utils/utils";

type NumericFieldProps<
  TValues extends FieldValues,
  TName extends FieldPathByValue<TValues, number | undefined>,
> = {
  control: Control<TValues>;
  name: TName;
  rules?: ControllerProps<TValues, TName>["rules"];
  id: string;
  label: React.ReactNode;
  help?: React.ReactNode;
  icon?: LucideIcon;
  /** Prefijo decorativo, p. ej. "$". */
  prefix?: string;
  placeholder?: string;
  readOnly?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Ids extra para `aria-describedby`. */
  describedBy?: string | string[];
  /**
   * Vista previa del valor (normalmente `<ValuePreview />`). Recibe `undefined`
   * si el campo está vacío o el texto es inválido (nunca NaN), así que la
   * regla de cuándo mostrar el importe la decide la página.
   */
  renderPreview?: (value: number | undefined) => React.ReactNode;
  className?: string;
  inputClassName?: string;
};

function toPreviewValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/**
 * Campo numérico (COP o unidades) para react-hook-form: `Controller` +
 * `NumericInput` + `FormField`.
 *
 * - Reenvía `field.ref`: al fallar la validación RHF enfoca este campo.
 * - La vista previa visible se actualiza al teclear sin `aria-live`; una
 *   región `role="status"` oculta la anuncia solo al salir del campo y solo
 *   si el valor cambió, para no anunciar cada pulsación.
 */
function NumericField<
  TValues extends FieldValues,
  TName extends FieldPathByValue<TValues, number | undefined>,
>({
  control,
  name,
  rules,
  id,
  label,
  help,
  icon,
  prefix,
  placeholder,
  readOnly,
  disabled,
  autoFocus,
  describedBy,
  renderPreview,
  className,
  inputClassName,
}: NumericFieldProps<TValues, TName>) {
  const changedSinceFocus = React.useRef(false);
  const { submitCount } = useFormState({ control });
  // `submitCount` en el que el usuario tecleó por última vez, o null si no está
  // editando (reposo, salió del campo, o recibió el foco sin teclear).
  const [editingAt, setEditingAt] = React.useState<number | null>(null);
  const isEditing = editingAt === submitCount;
  const [announced, setAnnounced] = React.useState<{
    value: number | undefined;
  } | null>(null);

  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field, fieldState }) => {
        const previewValue = toPreviewValue(field.value);
        // Mientras se teclea no se muestra ni anuncia el error: los pasos
        // intermedios ("45." camino de "45.000") serían falsos errores, y el de
        // un paso anterior sigue ahí hasta que termina la revalidación
        // asíncrona. Reaparece al salir del campo o al enviar (`submitCount`
        // cambia), con lo que el error de un envío fallido sí se anuncia.
        const error = isEditing ? undefined : fieldState.error;

        return (
          <>
            <FormField
              id={id}
              label={label}
              help={help}
              icon={icon}
              prefix={prefix}
              describedBy={describedBy}
              error={error?.message}
              invalid={error != null}
              preview={renderPreview ? renderPreview(previewValue) : undefined}
              className={className}
            >
              {(a11y) => (
                <NumericInput
                  {...a11y}
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                  placeholder={placeholder}
                  readOnly={readOnly}
                  disabled={disabled ?? field.disabled}
                  autoFocus={autoFocus}
                  className={cn(a11y.className, inputClassName)}
                  onFocus={() => {
                    changedSinceFocus.current = false;
                    setEditingAt(null);
                  }}
                  onValueChange={(next) => {
                    changedSinceFocus.current = true;
                    setEditingAt(submitCount);
                    field.onChange(next);
                  }}
                  onBlur={() => {
                    setEditingAt(null);
                    field.onBlur();
                    if (renderPreview && changedSinceFocus.current) {
                      setAnnounced({ value: previewValue });
                    }
                  }}
                />
              )}
            </FormField>
            {renderPreview ? (
              <div role="status" className="sr-only">
                {announced ? renderPreview(announced.value) : null}
              </div>
            ) : null}
          </>
        );
      }}
    />
  );
}

export { NumericField };
export type { NumericFieldProps };
