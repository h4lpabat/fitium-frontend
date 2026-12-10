import { Mail, Phone, UserRound } from "lucide-react";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

import { Input } from "@/shared/ui";
import { FormField } from "@/shared/ui/molecules/form-field";
import type { CustomerFormValues } from "@/features/customers/types/customer-form";

type CustomerFormFieldsProps = {
  formId: string;
  register: UseFormRegister<CustomerFormValues>;
  errors: FieldErrors<CustomerFormValues>;
  isReadOnly: boolean;
};

/** Name, last name, email and phone fields of the customer form. */
function CustomerFormFields({
  formId,
  register,
  errors,
  isReadOnly,
}: CustomerFormFieldsProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`${formId}-firstName`}
          label="Nombre"
          icon={UserRound}
          error={errors.firstName?.message}
        >
          {(control) => (
            <Input
              {...control}
              type="text"
              placeholder="Ej. Lucía"
              readOnly={isReadOnly}
              autoFocus
              {...register("firstName")}
            />
          )}
        </FormField>

        <FormField
          id={`${formId}-lastName`}
          label="Apellido"
          icon={UserRound}
          error={errors.lastName?.message}
        >
          {(control) => (
            <Input
              {...control}
              type="text"
              placeholder="Ej. Fernández"
              readOnly={isReadOnly}
              {...register("lastName")}
            />
          )}
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`${formId}-email`}
          label="Correo (opcional)"
          icon={Mail}
          error={errors.email?.message}
        >
          {(control) => (
            <Input
              {...control}
              type="email"
              placeholder="cliente@correo.com"
              readOnly={isReadOnly}
              {...register("email")}
            />
          )}
        </FormField>

        <FormField
          id={`${formId}-phone`}
          label="Celular (opcional)"
          icon={Phone}
          error={errors.phone?.message}
          help="10 dígitos; puedes usar espacios (ej. 300 123 4567)."
        >
          {(control) => (
            <Input
              {...control}
              type="tel"
              placeholder="Ej. 300 123 4567"
              readOnly={isReadOnly}
              {...register("phone")}
            />
          )}
        </FormField>
      </div>
    </>
  );
}

export { CustomerFormFields };
