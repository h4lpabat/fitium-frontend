import type { LucideIcon } from "lucide-react";
import * as React from "react";
import {
  Controller,
  type Control,
  type ControllerProps,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";

import { FormField } from "@/components/form/form-field";
import { NumericInput } from "@/components/ui/numeric-input";
import { cn } from "@/lib/utils";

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

        return (
          <>
            <FormField
              id={id}
              label={label}
              help={help}
              icon={icon}
              prefix={prefix}
              describedBy={describedBy}
              error={fieldState.error?.message}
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
                  }}
                  onValueChange={(next) => {
                    changedSinceFocus.current = true;
                    field.onChange(next);
                  }}
                  onBlur={() => {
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
