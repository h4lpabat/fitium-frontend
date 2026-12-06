import z from "zod";

import type { Customer } from "@/features/customers/types/customer";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Celular colombiano: 10 dígitos, inicia en 3. */
const MOBILE_PATTERN = /^3\d{9}$/;

/** Quita separadores y el prefijo país, como hace el servidor. */
function normalizePhoneDigits(value: string) {
  let digits = value.replace(/[\s().-]/g, "");

  if (digits.startsWith("+57")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("57") && digits.length === 12) {
    digits = digits.slice(2);
  }

  return digits;
}

export const customerFormSchema = z.object({
  firstName: z
    .string("El nombre es obligatorio.")
    .trim()
    .min(1, "El nombre es obligatorio.")
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(50, "El nombre no puede tener más de 50 caracteres."),
  lastName: z
    .string("El apellido es obligatorio.")
    .trim()
    .min(1, "El apellido es obligatorio.")
    .min(3, "El apellido debe tener al menos 3 caracteres.")
    .max(50, "El apellido no puede tener más de 50 caracteres."),
  email: z
    .string()
    .trim()
    .max(150, "El correo no puede tener más de 150 caracteres.")
    .refine(
      (value) => value === "" || EMAIL_PATTERN.test(value),
      "El correo no tiene un formato válido.",
    ),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || MOBILE_PATTERN.test(normalizePhoneDigits(value)),
      "El celular debe tener 10 dígitos y empezar por 3.",
    ),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;

export type CustomerFormMode = "create" | "edit";

export const EMPTY_CUSTOMER_FORM_VALUES: CustomerFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
};

/** Valores del formulario a partir del cliente que se edita. */
export function customerToFormValues(customer: Customer): CustomerFormValues {
  return {
    firstName: customer.firstName,
    lastName: customer.lastName,
    email: customer.email ?? "",
    phone: customer.phone ?? "",
  };
}

/** Textos visibles del formulario y de sus avisos, por modo. */
export const CUSTOMER_FORM_COPY = {
  create: {
    title: "Nuevo cliente",
    description: "Añade un cliente y sus datos de contacto a la lista.",
    submitLabel: "Guardar cliente",
    errorTitle: "No pudimos crear el cliente",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    successToast: (name: string) => ({
      title: "Cliente creado",
      description: `"${name}" ya está en la lista de clientes.`,
    }),
  },
  edit: {
    title: "Editar cliente",
    description: "Actualiza los datos de contacto de este cliente.",
    submitLabel: "Guardar cambios",
    errorTitle: "No pudimos editar el cliente",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    successToast: (name: string) => ({
      title: "Cliente actualizado",
      description: `Los datos de "${name}" se guardaron correctamente.`,
    }),
  },
} satisfies Record<CustomerFormMode, unknown>;
