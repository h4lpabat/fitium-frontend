import { Tag } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { FormField } from "@/shared/ui/molecules/form-field";
import { Input } from "@/shared/ui";

type PlanNameFieldProps = {
  id: string;
  error?: string;
  readOnly?: boolean;
  /** `register("name")` of the form that owns the field. */
  registration: UseFormRegisterReturn;
};

/** Plan name input shared by the create and edit dialogs. */
function PlanNameField({ id, error, readOnly, registration }: PlanNameFieldProps) {
  return (
    <FormField id={id} label="Nombre del plan" icon={Tag} error={error}>
      {(fieldControl) => (
        <Input
          {...fieldControl}
          type="text"
          placeholder="Ej. Mensual, Anual…"
          readOnly={readOnly}
          autoFocus
          {...registration}
        />
      )}
    </FormField>
  );
}

export { PlanNameField };
